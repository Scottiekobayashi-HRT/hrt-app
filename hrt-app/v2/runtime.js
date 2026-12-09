/* HRT v2: a small renderer for the Blend G design.
   The design is one HTML template with {{ name }} holes, <template data-if="name"> blocks,
   and a Component class whose renderVals() returns the values for the holes.
   Each render updates only the holes whose values changed. */
(function () {
  'use strict';
  var HOLE = /\{\{\s*([A-Za-z_$][\w$]*)\s*\}\}/g;
  var ONLY = /^\s*\{\{\s*([A-Za-z_$][\w$]*)\s*\}\}\s*$/;
  var EVENTS = { onclick: 'click', onchange: 'input', onsubmit: 'submit', oninput: 'input' };

  function DCLogic(props) { this.props = props || {}; this.state = {}; }
  DCLogic.prototype.setState = function (patch) {
    var st = this.state, k;
    if (typeof patch === 'function') patch = patch(st);
    for (k in patch) if (Object.prototype.hasOwnProperty.call(patch, k)) st[k] = patch[k];
    if (this.__schedule) this.__schedule();
  };
  window.DCLogic = DCLogic;

  function textOf(v) { return v === undefined || v === null || v === false || v === true ? '' : String(v); }

  // Build a "block": a live copy of a template fragment plus its bindings.
  function Block(frag, root) {
    this.root = root;
    this.bind = [];   // {type, el, ...}
    this.nodes = [];
    var clone = frag.cloneNode(true);
    this.scan(clone);
    for (var n = clone.firstChild; n; n = n.nextSibling) this.nodes.push(n);
    this.frag = clone;
  }
  Block.prototype.scan = function (node) {
    var self = this;
    var walker = [], i;
    (function walk(n) {
      var child = n.firstChild;
      while (child) {
        var next = child.nextSibling;
        if (child.nodeType === 1) {
          if (child.tagName === 'TEMPLATE' && child.hasAttribute('data-if')) {
            var anchor = document.createComment('if ' + child.getAttribute('data-if'));
            child.parentNode.replaceChild(anchor, child);
            self.bind.push({ type: 'if', name: child.getAttribute('data-if'), anchor: anchor, frag: child.content, block: null, last: undefined });
          } else {
            self.attrs(child);
            walk(child);
          }
        } else if (child.nodeType === 3 && child.nodeValue.indexOf('{{') >= 0) {
          self.text(child);
        }
        child = next;
      }
    })(node);
  };
  Block.prototype.attrs = function (el) {
    var list = [], i, a;
    for (i = 0; i < el.attributes.length; i++) list.push(el.attributes[i]);
    for (i = 0; i < list.length; i++) {
      a = list[i];
      if (a.value.indexOf('{{') < 0) continue;
      var lname = a.name.toLowerCase();
      if (EVENTS[lname]) {
        var m = ONLY.exec(a.value);
        el.removeAttribute(a.name);
        if (m) this.event(el, EVENTS[lname], m[1]);
        continue;
      }
      el.removeAttribute(a.name);
      var only = ONLY.exec(a.value);
      var isProp = (lname === 'value' && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
      this.bind.push({ type: isProp ? 'prop' : 'attr', el: el, name: a.name, tpl: a.value, only: only ? only[1] : null, last: undefined });
    }
    if (el.tagName === 'A' && el.getAttribute('href') === '#') {
      el.addEventListener('click', function (e) { e.preventDefault(); });
    }
  };
  Block.prototype.event = function (el, type, name) {
    var root = this.root;
    el.addEventListener(type, function (e) {
      var fn = root.vals && root.vals[name];
      if (type === 'submit') e.preventDefault();
      if (typeof fn === 'function') fn(e);
    });
  };
  Block.prototype.text = function (node) {
    var parts = node.nodeValue.split(HOLE), parent = node.parentNode, i;
    // split gives [text, name, text, name, ...]
    for (i = 0; i < parts.length; i++) {
      if (i % 2 === 0) { if (parts[i]) parent.insertBefore(document.createTextNode(parts[i]), node); }
      else {
        var t = document.createTextNode('');
        parent.insertBefore(t, node);
        this.bind.push({ type: 'text', el: t, name: parts[i], last: undefined });
      }
    }
    parent.removeChild(node);
  };
  Block.prototype.fill = function (tpl, v) { return tpl.replace(HOLE, function (_, n) { return textOf(v[n]); }); };
  Block.prototype.update = function (v) {
    for (var i = 0; i < this.bind.length; i++) {
      var b = this.bind[i], val;
      if (b.type === 'text') {
        val = textOf(v[b.name]);
        if (val !== b.last) { b.el.nodeValue = val; b.last = val; }
      } else if (b.type === 'attr') {
        val = b.only ? v[b.only] : this.fill(b.tpl, v);
        if (val === false || val === null || val === undefined) {
          if (b.last !== null) { b.el.removeAttribute(b.name); b.last = null; }
        } else {
          val = val === true ? '' : String(val);
          if (val !== b.last) { b.el.setAttribute(b.name, val); b.last = val; }
        }
      } else if (b.type === 'prop') {
        val = textOf(b.only ? v[b.only] : this.fill(b.tpl, v));
        if (val !== b.last) { if (b.el.value !== val) b.el.value = val; b.last = val; }
      } else if (b.type === 'if') {
        var on = !!v[b.name];
        if (on && !b.block) {
          b.block = new Block(b.frag, this.root);
          b.block.update(v);
          b.anchor.parentNode.insertBefore(b.block.frag, b.anchor.nextSibling);
        } else if (on) {
          b.block.update(v);
        } else if (!on && b.block) {
          b.block.remove(); b.block = null;
        }
      }
    }
  };
  Block.prototype.remove = function () {
    for (var i = 0; i < this.bind.length; i++) if (this.bind[i].type === 'if' && this.bind[i].block) this.bind[i].block.remove();
    for (var j = 0; j < this.nodes.length; j++) if (this.nodes[j].parentNode) this.nodes[j].parentNode.removeChild(this.nodes[j]);
  };

  window.mountDC = function (Component, templateEl, mountEl) {
    var root = { vals: null };
    var comp = new Component({});
    var block = new Block(templateEl.content, root);
    var queued = false;
    function render() {
      queued = false;
      root.vals = comp.renderVals();
      block.update(root.vals);
    }
    comp.__schedule = function () { if (!queued) { queued = true; requestAnimationFrame(render); } };
    render();
    mountEl.appendChild(block.frag);
    window.__hrtComponent = comp;
    return comp;
  };
})();
