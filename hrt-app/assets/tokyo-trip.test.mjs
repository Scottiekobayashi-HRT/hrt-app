/* node assets/tokyo-trip.test.mjs  (run from hrt-app/hrt-app) */
import fs from 'fs';
global.window = {}; eval(fs.readFileSync('./assets/tokyo-trip.js', 'utf8')); eval(fs.readFileSync('./assets/wallet-store.js', 'utf8'));
const K = window.HRT_TOKYO_TRIP, S = window.HRT_WALLET_STORE; let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log((c ? '  PASS  ' : '  FAIL  ') + n + (c ? '' : ' ' + x)); };
const P = (n, lng, lat, kind = 'shops', o = {}) => ({ pid: 'TKY-' + n, ll: [lng, lat], kind, ...o });
ok('junk becomes an empty trip', JSON.stringify(K.clean({ stops: [1, '<b>', 'TKY-1', 'TKY-1'], me: 'x', from: { n: 1 } })) === '{"v":1,"link":false,"me":false,"from":null,"stops":["TKY-1"]}');
ok('a trip from the first preview keeps its places', K.clean({ days: [['TKY-3'], ['TKY-1']], later: ['TKY-2'] }).stops.join() === 'TKY-3,TKY-1,TKY-2');
let t = K.clean(null); ['TKY-1', 'TKY-2', 'TKY-3', 'TKY-1'].forEach(i => K.add(t, i)); ok('stays in the order tapped, no doubles', t.stops.join() === 'TKY-1,TKY-2,TKY-3');
K.nudge(t, 'TKY-3', -1); K.nudge(t, 'TKY-1', -1); ok('move up', t.stops.join() === 'TKY-1,TKY-3,TKY-2');
K.arrange(t, ['TKY-2', 'TKY-9', 'TKY-1']); ok('new order keeps a stop added elsewhere', t.stops.join() === 'TKY-2,TKY-1,TKY-3');
const line = [3, 1, 4, 0, 2].map(i => P(i, 139.7 + i * .01, 35.66)); ok('shortest order', K.shortest(line, [139.69, 35.66]).map(p => p.pid).join() === 'TKY-0,TKY-1,TKY-2,TKY-3,TKY-4');
const R = Array.from({ length: 80 }, (_, i) => P(i, 139.6 + Math.random() * .2, 35.6 + Math.random() * .1)), s = Date.now(), q = K.shortest(R, null);
ok('80 stops: none lost, shorter, fast', new Set(q.map(p => p.pid)).size === 80 && K.length(q) < K.length(R) && Date.now() - s < 1500, Date.now() - s);
// saving to the account
const card = { id: 'a', cardId: 'amex-gold', opened: '' }; let st = { wallet: { v: 1, cards: [card], points: [] }, prefs: { x: 1 } }, failR = 0;
window.$memberstackDom = { getMemberJSON: async () => { await 0; if (failR) throw Error('net'); return { data: JSON.parse(JSON.stringify(st)) }; }, updateMemberJSON: async ({ json }) => { await new Promise(r => setTimeout(r, 5)); st = JSON.parse(JSON.stringify(json)); } };
const step = i => S.updateKey('tokyo', x => K.add(K.clean(x), i));
await Promise.all([step('TKY-1'), S.update(w => { w.cards.push({ ...card, id: 'b' }); }), step('TKY-2')]);
ok('trip and wallet saves at the same time all land', st.tokyo.stops.join() === 'TKY-1,TKY-2' && st.wallet.cards.length === 2 && st.prefs.x === 1, JSON.stringify(st));
ok('trip loads back', (await S.loadKey('tokyo')).stops.length === 2);
failR = 1; const before = JSON.stringify(st); ok('failed read writes nothing', await step('TKY-9').then(() => 'ok', e => e.code) === 'READ_FAILED' && JSON.stringify(st) === before); failR = 0;
ok('only listed keys', await S.updateKey('wallet', () => ({})).then(() => 'ok', e => e.code) === 'BAD_KEY');
console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
