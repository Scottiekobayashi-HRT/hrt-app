/* HRT dictation (Dec 17, Scottie): every box where a member types a question or an answer
   gets a mic button, so they can type or talk anywhere. Works on any page of /v2/, including
   boxes that Wayfinder and Ask Scottie add later (a watcher adds the mic when a box appears).
   - Boxes that already have their own mic (the big ask box, the chat, About Ask Scottie) are left alone.
   - To keep a box without a mic, add data-mic="off" to it.
   - Browsers without speech recognition (for example Firefox) simply show no mic. */
(function () {
  'use strict';
  var R = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!R) return;

  var ASKY = /ask|follow|type|tell|question|answer|city|airport|destination|where|what|how|example|update|note|message|tokyo|march|dates?|trip|travel/i;
  var SKIP = /^(month|month and year|your email address|search the blog|start typing a card name)$/i;
  var MIC = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1b2430" stroke-width="1.9" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"></rect><path d="M5 11a7 7 0 0 0 14 0M12 18v3"></path></svg>';
  var live = null;

  function wants(el) {
    if (el.__hrtMic || el.disabled || el.readOnly) return false;
    if (el.getAttribute('data-mic') === 'off') return false;
    if (el.closest('header')) return false;
    if (el.tagName === 'INPUT') {
      var t = (el.getAttribute('type') || 'text').toLowerCase();
      if (t !== 'text' && t !== 'search') return false;
      var ph = (el.getAttribute('placeholder') || '').trim();
      if (!ph || SKIP.test(ph) || !ASKY.test(ph)) return false;
    }
    // already has a mic next to it (the original ask boxes)
    var p = el.parentElement;
    if (p && p.querySelector('button:not(.hrt-mic)[aria-label*="Speak"], button:not(.hrt-mic)[aria-label*="speak"], button:not(.hrt-mic)[aria-label*="mic" i]')) return false;
    return true;
  }

  function setVal(el, text) {
    var proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    var desc = Object.getOwnPropertyDescriptor(proto, 'value');
    var now = el.value || '';
    var next = now && !/\s$/.test(now) ? now + ' ' + text : now + text;
    if (desc && desc.set) desc.set.call(el, next); else el.value = next;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function style(btn, on) {
    btn.style.background = on ? '#fbe6d9' : '#f6f4f1';
    btn.style.boxShadow = on ? '0 0 0 3px rgba(217,112,64,0.45)' : 'none';
  }

  function add(el) {
    el.__hrtMic = true;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'hrt-mic';
    btn.setAttribute('aria-label', 'Speak instead of typing');
    btn.title = 'Tap and talk';
    btn.innerHTML = MIC;
    var area = el.tagName === 'TEXTAREA';
    btn.style.cssText = 'flex: none; width: 38px; height: 38px; border-radius: 50%; border: 1px solid #e4e0da; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; vertical-align: middle;' + (area ? ' margin-top: 6px;' : ' margin-left: 6px;');
    style(btn, false);
    btn.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (live) { try { live.stop(); } catch (x) {} return; }
      var r;
      try { r = new R(); } catch (x) { return; }
      r.lang = 'en-US'; r.interimResults = false; r.maxAlternatives = 1;
      r.onresult = function (ev) { var t = ev.results[0] && ev.results[0][0] ? ev.results[0][0].transcript : ''; if (t) setVal(el, t); };
      r.onend = r.onerror = function () { live = null; style(btn, false); try { el.focus(); } catch (x) {} };
      live = r; style(btn, true);
      try { r.start(); } catch (x) { live = null; style(btn, false); }
    });
    var pcs = getComputedStyle(el.parentNode), pd = /flex/.test(pcs.display) && /^row/.test(pcs.flexDirection) ? 'row' : 'other';
    if (area) {
      var row = document.createElement('div');
      row.style.cssText = 'display: flex; justify-content: flex-end';
      var clip = el.getAttribute('data-clip');
      if (clip) { /* a paper clip next to the mic, same as the "Add a photo" button (My Coaching listens for data-pic) */
        var lab = document.createElement('label'); lab.className = 'hrt-clip'; lab.title = 'Add a photo'; lab.style.cssText = btn.style.cssText + ';position:relative;overflow:hidden';
        lab.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1b2430" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 11.5l-8.6 8.6a5.4 5.4 0 0 1-7.6-7.6l8.9-8.9a3.6 3.6 0 0 1 5.1 5.1l-8.9 8.9a1.8 1.8 0 0 1-2.5-2.5l8.1-8.1"/></svg><input type="file" accept="image/*" aria-label="Add a photo" style="position:absolute;inset:0;opacity:0;cursor:pointer;font-size:0">';
        lab.querySelector('input').setAttribute('data-pic', clip); row.style.gap = '8px'; row.appendChild(lab);
      }
      row.appendChild(btn);
      el.parentNode.insertBefore(row, el.nextSibling);
    } else if (pd === 'row') {
      el.parentNode.insertBefore(btn, el.nextSibling);
    } else {
      // not in a row: tuck the mic inside the right end of the box
      var wrap = document.createElement('span');
      wrap.style.cssText = 'position: relative; display: block';
      el.parentNode.insertBefore(wrap, el);
      wrap.appendChild(el);
      var pr = parseFloat(getComputedStyle(el).paddingRight) || 0;
      el.style.paddingRight = (pr + 40) + 'px';
      el.style.boxSizing = 'border-box';
      btn.style.position = 'absolute'; btn.style.right = '6px'; btn.style.top = '50%';
      btn.style.transform = 'translateY(-50%)'; btn.style.width = '32px'; btn.style.height = '32px'; btn.style.marginLeft = '0';
      wrap.appendChild(btn);
    }
  }

  var queued = false;
  function scan() {
    queued = false;
    var list = document.querySelectorAll('textarea, input');
    for (var i = 0; i < list.length; i++) if (wants(list[i])) add(list[i]);
  }
  function soon() { if (!queued) { queued = true; requestAnimationFrame(scan); } }
  new MutationObserver(soon).observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', soon); else soon();
})();
