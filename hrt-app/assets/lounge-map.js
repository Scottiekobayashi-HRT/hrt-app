/* HRT HNL Lounge Map (window.HRT_LOUNGE_MAP)
   Built on the same map system as the MGMC Fall Fest map: pins with labels that never
   overlap, filter chips, quick-find buttons, a slide-in lounge card, and on phones a
   preview that opens full screen with tabs at the bottom and a swipe-down sheet.
   Desktop (widget 900px or wider): list on the left, map on the right.
   "What gets you in?" lights up the lounges a member can use. Signed-in members' My Wallet
   cards are picked for them (setWallet); everyone else picks by hand (kept in this browser).
   Everything lives in a shadow root so none of these styles touch the dashboard.

   3D (Dec 25, 2026): with opts.d3 = { level: fn, base: 'assets/' } a "See it in 3D" button shows. Pro members get
   lounge-3d.js, loaded on the first tap; everyone else sees what Pro adds. The website copy has no d3, so no button.

   mount(host, { lounges, site, d3 }) returns { show(id), mine(), setWallet(cardIds), resize() }.
   The lounge list itself stays in app.js (LOUNGES), shared with My Wallet through connect.js. */
(function () {
  "use strict";

  /* Card ids match the My Wallet catalog. Card rules match connect.js (checked Oct 17, 2026).
     Status, ticket and stay rules come from each lounge's own access list in app.js. */
  var PP = "Priority Pass, enroll through your card first";
  var SKY = "Sky Club access on a same-day Delta flight";
  var HAVE = [
    { g: "Cards", items: [
      { id: "amex-platinum", label: "Amex Platinum", opens: [["iass", PP], ["premier", PP], ["delta", SKY]] },
      { id: "amex-business-platinum", label: "Amex Business Platinum", opens: [["iass", PP], ["premier", PP], ["delta", SKY]] },
      { id: "chase-sapphire-reserve", label: "Chase Sapphire Reserve", opens: [["iass", PP], ["premier", PP]] },
      { id: "chase-sapphire-reserve-business", label: "Sapphire Reserve for Business", opens: [["iass", PP], ["premier", PP]] },
      { id: "capone-venture-x", label: "Capital One Venture X", opens: [["iass", PP], ["premier", PP]] }
    ] },
    { g: "Memberships and status", items: [
      { id: "ppm", label: "Priority Pass membership", opens: [["iass", "Priority Pass"], ["premier", "Priority Pass"]] },
      { id: "star", label: "Star Alliance Gold", opens: [["ana", "Star Alliance Gold, usually on an international Star flight"], ["united", "Star Alliance Gold, usually on an international Star flight"]] },
      { id: "ow", label: "Oneworld Sapphire or Emerald", opens: [["qantas", "Oneworld status, usually on an international Oneworld flight"], ["sakura", "Oneworld status, usually on an international Oneworld flight"]] },
      { id: "st", label: "SkyTeam Elite Plus", opens: [["korean", "SkyTeam Elite Plus, usually on an international SkyTeam flight"]] },
      { id: "atmos", label: "Atmos elite status", opens: [["plumeria", "Atmos elite status"]] },
      { id: "pualani", label: "Pualani Platinum or Gold", opens: [["premier", "Pualani Platinum or Gold"]] }
    ] },
    { g: "Flying business or first today on", items: [
      { id: "f-ana", label: "ANA", opens: [["ana", "Your ANA business or first ticket"]] },
      { id: "f-jal", label: "JAL", opens: [["sakura", "Your JAL business or first ticket"]] },
      { id: "f-qf", label: "Qantas", opens: [["qantas", "Your Qantas business or first ticket"]] },
      { id: "f-ua", label: "United Polaris", opens: [["united", "Your United Polaris ticket"]] },
      { id: "f-dl", label: "Delta One", opens: [["delta", "Your Delta One ticket"]] },
      { id: "f-ke", label: "Korean Air", opens: [["korean", "Your Korean Air business or first ticket"]] },
      { id: "f-aa", label: "American", opens: [["admirals", "Your American business or first ticket"]] },
      { id: "f-ha", label: "Hawaiian", opens: [["plumeria", "Your Hawaiian business or first ticket"], ["premier", "Your Hawaiian first class ticket"]] }
    ] },
    { g: "Other ways in", items: [
      { id: "day", label: "I would buy a day pass", opens: [["plumeria", "A day pass"], ["premier", "A day pass"], ["admirals", "A day pass"]] },
      { id: "ko", label: "Staying at a Ko Olina resort", opens: [["koolina", "Your Ko Olina resort stay, reserve ahead"]] },
      { id: "lanai", label: "Staying at Four Seasons or Sensei Lānaʻi", opens: [["fslanai", "Your Four Seasons or Sensei Lānaʻi stay"]] }
    ] }
  ];
  /* Short pin labels; the card and list show the full name */
  var SHORT = { ana: "ANA Lounge", qantas: "Qantas", sakura: "JAL Sakura", delta: "Delta Sky Club", iass: "IASS Lounge", korean: "Korean Air",
    fslanai: "Four Seasons Lanai", deltanew: "New Sky Club", southwest: "Southwest", alaskahawaiian: "New Alaska/Hawaiian" };
  /* Label priority: 1 shows at the first zoom, 2 a little closer, 3 closer still */
  var PRI = { admirals: 2, korean: 2, fslanai: 2, koolina: 2 };
  var GUIDES = [
    { t: "Have Priority Pass?", p: "Two lounges take it: IASS in Terminal 2 and Premier Club in Terminal 1. Enroll through your card first.", cat: "pp", ids: ["iass", "premier"] },
    { t: "Flying to Japan?", p: "ANA and JAL both run lounges in Terminal 2. Business class on either gets you in, and ANA is the top rated lounge at HNL.", cat: "air", ids: ["ana", "sakura"] },
    { t: "Staying at Ko Olina or Lānaʻi?", p: "Two resort lounges sit inside Terminal 2 for hotel guests only. Ko Olina needs a reservation.", cat: "resort", ids: ["koolina", "fslanai"] },
    { t: "What lounges are coming?", p: "A bigger Delta Sky Club, Southwest's first ever lounge, and a new Alaska and Hawaiian lounge in Terminal 1.", cat: "soon", ids: ["deltanew", "southwest", "alaskahawaiian"] }
  ];
  var CATS = {
    pp: { label: "Priority Pass", c: "var(--c-pp)", icon: "pp" },
    air: { label: "Airline lounges", c: "var(--c-air)", icon: "drink" },
    resort: { label: "Resort guests", c: "var(--c-resort)", icon: "key" },
    soon: { label: "Coming soon", c: "var(--c-soon)", icon: "clock" }
  };
  var ORDER = ["pp", "air", "resort", "soon"];
  var ICONS = {
    pp: '<path fill-rule="evenodd" d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4zm9 1.4 1.1 2.3 2.5.3-1.8 1.7.4 2.5-2.2-1.2-2.2 1.2.4-2.5-1.8-1.7 2.5-.3z"/>',
    drink: '<path d="M4 3h16l-7 8.2V19h4v2H7v-2h4v-7.8z"/>',
    plane: '<path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/>',
    key: '<path fill-rule="evenodd" d="M14.5 3a6.5 6.5 0 0 0-6.2 8.5L2 17.8V22h4.2v-2.2h2.2v-2.2h2.2l1.9-1.9A6.5 6.5 0 1 0 14.5 3zm1.8 3.2a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 0 1 0-3.2z"/>',
    clock: '<path fill-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 5v4.6l3.6 2.1-1 1.7L11 12.7V7z"/>',
    card: '<path fill-rule="evenodd" d="M2 6.5A2.5 2.5 0 0 1 4.5 4h15A2.5 2.5 0 0 1 22 6.5v11a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 17.5zM4 8v2h16V8zm2 6v2h5v-2z"/>',
    map: '<path d="M15 4l-6-2-6 2v16l6-2 6 2 6-2V2zm-1 13.6l-4-1.3V4.4l4 1.3z"/>',
    ext: '<path d="M14 3h7v7h-2V6.4l-8.3 8.3-1.4-1.4L17.6 5H14zM5 5h6v2H5v12h12v-6h2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/>',
    one: '<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1.2 15h-2.4V9.6L9 10.4V8.2L11.6 7h1.6z"/>',
    two: '<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm3.6 15H8.4v-1.8l3.5-3.4c.9-.9 1.2-1.4 1.2-2 0-.7-.5-1.2-1.3-1.2-.8 0-1.4.5-1.5 1.4l-2.2-.3C8.4 7.9 9.9 6.8 12 6.8c2.1 0 3.6 1.2 3.6 3 0 1.1-.5 2-1.7 3.2l-2 1.9h3.7z"/>'
  };
  var CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var FULL_IC = '<svg viewBox="0 0 24 24"><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/></svg>';
  var X_IC = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  var LIST_IC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg>';
  var W = 1600, H = 1000;
  var STORE = "hrtLoungeHave";

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function ic(n, cls) { return '<svg' + (cls ? ' class="' + cls + '"' : '') + ' viewBox="0 0 24 24" aria-hidden="true">' + ICONS[n] + '</svg>'; }
  function catOf(l) { var t = l.tags || []; return l.soon ? "soon" : t.indexOf("priority-pass") > -1 ? "pp" : t.indexOf("resort-only") > -1 ? "resort" : "air"; }

  /* ---------- the drawing: HNL level 2, traced from OpenStreetMap ----------
     Building, jet bridge and gate outlines come from OpenStreetMap (© OpenStreetMap contributors, ODbL),
     pulled Dec 15, 2026. Makai (runways) at the top, mauka (roads) at the bottom, Diamond Head to the left,
     ʻEwa to the right, so it reads the way you face the ramp from inside the terminal.
     Points are [lat, lon] stored as (lat - 21) * 1e5 and (lon + 158) * 1e5. Lounge spots are approximate. */
  var OSM = {"gate":[["E8",32916,7989],["C8",32915,7386],["D1",33168,7864],["E10",32915,7970],["E9",32918,7957],["A20",33291,7570],["A14",33493,7605],["A15",33457,7598],["A16",33425,7593],["B5",33234,7533],["A17",33396,7588],["A19",33327,7576],["A18",33356,7581],["B4",33206,7526],["B1",33223,7580],["B2",33216,7564],["B3",33213,7551],["A13",33521,7616],["C1",33078,7683],["C3",32937,7657],["C4",32913,7629],["E4",32977,8001],["F2",33118,8200],["C2",33004,7670],["D2",33176,7820],["E5",32969,7958],["C5",32914,7595],["C6",32913,7523],["C7",32914,7448],["E7",32941,7955],["E6",32936,7992],["F1",33144,8132],["E1",33044,7972],["E2",33036,8012],["E3",33023,7968],["C9",32940,7365],["G1",33004,8302],["G2",32963,8297],["G3",32932,8307],["G4",32913,8337],["G5",32912,8409],["G6",32912,8480],["G7",32913,8536],["G8",32913,8578],["G9",32913,8601],["G10",32924,8621],["A3",33650,7582],["A8",33632,7519],["A6",33658,7528],["A5",33657,7533],["A1",33638,7662],["A2",33639,7658],["A4",33651,7576],["A7",33639,7521],["A9",33608,7519],["A12",33600,7573],["A10",33607,7523],["A11",33601,7567]],"jet":[[33512,7579,33515,7580,33525,7602,33522,7609],[33485,7576,33487,7577,33493,7605],[33451,7567,33454,7568,33457,7598],[33419,7564,33422,7565,33425,7593],[33388,7558,33390,7558,33396,7588],[33345,7553,33348,7553,33356,7581],[33313,7549,33316,7550,33327,7576],[33275,7551,33278,7552,33291,7570],[33226,7511,33234,7533],[33181,7512,33206,7526],[33199,7542,33213,7551],[33216,7564,33200,7581],[32945,7353,32934,7325,32932,7326,32925,7312,32922,7312],[32933,7354,32930,7349,32925,7331,32922,7332],[32930,7356,32922,7354,32921,7355],[32910,7375,32882,7368,32880,7369],[32907,7379,32897,7383,32896,7386],[32907,7447,32899,7444,32891,7464],[32899,7444,32882,7443,32881,7445],[32907,7520,32885,7521,32886,7523],[32907,7524,32894,7534,32894,7537],[32907,7593,32887,7593,32886,7595],[32907,7598,32898,7605,32898,7607],[32907,7627,32890,7634,32885,7640,32874,7644],[32910,7633,32904,7636,32898,7656,32900,7659],[32932,7660,32929,7669,32928,7684,32930,7686],[33001,7672,32998,7679,33008,7700,33010,7701],[33069,7683,33066,7691,33076,7710,33078,7711],[33073,7684,33075,7695,33077,7696],[33005,7672,33007,7681,33009,7682],[32938,7661,32941,7673,32944,7674],[32911,7635,32908,7647],[33176,7813,33178,7800,33193,7802],[33178,7800,33164,7804,33164,7807],[33178,7800,33173,7791,33155,7802,33150,7806,33150,7808],[33167,7862,33149,7862,33148,7864],[33168,7870,33172,7877,33171,7879,33161,7875,33160,7877],[33055,7972,33085,7959,33083,7957,33067,7957],[33024,7964,33025,7963,33019,7947,33016,7946],[32969,7954,32967,7937,32964,7935],[32944,7950,32935,7925,32932,7925],[32915,7954,32907,7951,32894,7940,32893,7941],[32907,7951,32904,7936,32893,7921,32890,7921],[32911,7968,32908,7969,32886,7967,32886,7969],[32911,7984,32901,8000,32903,8001],[32918,7993,32918,7996,32910,8002,32912,8004],[32937,7997,32936,8016,32938,8016],[32979,8004,32978,8009,32988,8025,32990,8025],[33038,8014,33040,8034,33042,8034],[33135,8149,33138,8129,33140,8129],[33125,8128,33126,8125,33138,8129,33126,8117,33113,8111,33112,8114],[33116,8196,33096,8193,33096,8196],[33013,8270,33016,8272,33016,8287,33012,8297],[33004,8279,33006,8281,33008,8296],[32953,8265,32956,8265,32964,8279,32963,8289],[32945,8273,32948,8273,32959,8290],[32910,8284,32912,8283,32925,8293,32928,8301],[32916,8303,32918,8300,32925,8305],[32885,8343,32902,8328,32907,8333],[32894,8347,32895,8343,32907,8338],[32888,8418,32888,8416,32902,8402,32907,8407],[32898,8419,32898,8416,32907,8411],[32888,8492,32888,8489,32910,8483],[33601,7567,33598,7567,33580,7545],[33608,7519,33603,7516,33606,7496,33611,7481],[33600,7573,33594,7570,33586,7590,33572,7583],[33607,7523,33599,7523,33590,7513],[33206,7608,33206,7604,33223,7580],[33638,7662,33658,7667,33666,7667],[33639,7658,33643,7658,33644,7652,33660,7652],[33650,7582,33656,7583,33663,7598,33685,7587],[33651,7576,33655,7577,33656,7571,33673,7570],[33657,7533,33665,7533,33672,7526,33696,7514],[33658,7528,33662,7529,33668,7512,33682,7504],[33658,7483,33646,7507,33637,7513,33636,7516]],"terminal":[["2",[33147,8102,33145,8119,33142,8118,33140,8129,33140,8132,33143,8133,33140,8154,33137,8153,33137,8149,33124,8147,33122,8156,33117,8156,33111,8168,33111,8189,33112,8193,33117,8194,33115,8204,33129,8206,33129,8202,33132,8203,33131,8209,33128,8209,33127,8216,33112,8213,33102,8279,33116,8282,33115,8288,33131,8288,33133,8274,33157,8279,33157,8281,33177,8284,33175,8293,33200,8297,33280,7768,33286,7769,33290,7744,33232,7734,33229,7755,33226,7754,33228,7740,33200,7735,33198,7743,33200,7743,33199,7753,33193,7778,33195,7778,33190,7820,33187,7819,33187,7815,33174,7813,33173,7822,33168,7821,33164,7827,33160,7842,33162,7859,33167,7860,33165,7870,33179,7872,33179,7868,33183,7869,33177,7903,33161,7900,33159,7902,33155,7928,33157,7927,33156,7937,33144,7943,33137,7987,33115,7984,33109,8022,33131,8026,33124,8070,33135,8080,33133,8090,33147,8102]],["E",[33074,7974,33073,7979,33064,7984,33061,8005,33068,8012,33068,8017,33135,8080,33133,8090,33050,8012,33047,8016,33043,8012,33042,8015,32913,7992,32910,7980,32911,7964,32920,7946,33049,7968,33049,7970,33054,7968,33056,7973,33157,7927,33156,7937,33074,7974]],["1",[33487,7670,33526,7676,33530,7652,33637,7670,33659,7520,33609,7511,33592,7625,33526,7613,33526,7610,33522,7609,33291,7570,33277,7568,33275,7578,33271,7578,33273,7567,33251,7564,33250,7573,33246,7573,33237,7562,33249,7551,33218,7515,33198,7534,33217,7557,33214,7577,33218,7578,33218,7580,33244,7586,33249,7585,33303,7595,33303,7607,33305,7612,33310,7613,33305,7652,33328,7656,33329,7649,33335,7650,33334,7654,33339,7655,33340,7651,33364,7655,33364,7659,33368,7660,33369,7656,33381,7658,33384,7659,33383,7665,33407,7669,33408,7663,33412,7663,33423,7665,33422,7669,33427,7669,33428,7666,33452,7670,33452,7674,33457,7675,33457,7671,33463,7672,33462,7679,33485,7683,33487,7670]],["EWA",[33133,7663,33131,7676,33135,7677,33133,7689,33127,7688,33126,7693,32931,7660,32907,7630,32907,7378,32935,7352,32978,7359,32976,7377,32980,7392,32983,7391,32986,7405,32972,7411,32959,7421,32952,7431,32946,7453,32947,7562,32953,7586,32962,7602,32974,7615,32995,7626,33135,7651,33133,7663]],["DH",[32941,8504,32934,8507,32936,8513,32927,8516,32919,8523,32919,8603,32930,8618,32925,8623,32913,8605,32913,8516,32911,8516,32910,8509,32910,8473,32907,8473,32907,8331,32929,8300,32964,8288,33044,8302,33041,8320,33044,8320,33040,8345,32994,8337,32985,8337,32972,8340,32960,8349,32951,8362,32947,8378,32947,8485,32950,8501,32941,8504]]],"garage":[["T1",[33387,7765,33370,7762,33371,7759,33339,7757,33321,7769,33313,7821,33310,7820,33309,7829,33312,7829,33311,7835,33320,7845,33353,7850,33352,7853,33361,7855,33361,7852,33374,7854,33387,7765]],["T2",[33354,7957,33356,7945,33300,7935,33299,7938,33292,7937,33291,7950,33297,7951,33287,8022,33286,8026,33279,8025,33277,8037,33284,8038,33273,8114,33266,8113,33264,8125,33271,8126,33271,8130,33327,8139,33328,8127,33334,8128,33346,8048,33343,8048,33347,8037,33359,7958,33354,7957]],["T1b",[33475,7681,33314,7654,33307,7709,33467,7736,33475,7681]]],"apron":[[32935,7352,32907,7378,32907,7630,32930,7660,33126,7693,33127,7688,33133,7689,33130,7707,33158,7719,33181,7747,33172,7822,33168,7821,33160,7837,33161,7860,33166,7861,33165,7870,33174,7872,33170,7898,33160,7897,33156,7909,33096,7902,33088,7955,33055,7970,32920,7945,32910,7968,32912,7993,33043,8013,33047,8017,33050,8013,33054,8017,33053,8027,33078,8049,33072,8093,33124,8107,33123,8117,33136,8122,33132,8148,33123,8147,33122,8156,33117,8155,33110,8174,33112,8194,33116,8194,33114,8213,33107,8220,33098,8279,33115,8282,33066,8302,32964,8288,32929,8300,32907,8331,32911,8606,32939,8646,32936,8652,33139,8938,33081,8984,32822,8618,32819,7253,32883,7256,32903,7274,32950,7334,32953,7355,32935,7352],[33097,7191,33247,7216,33235,7298,33273,7304,33277,7273,33379,7288,33382,7298,33376,7308,33365,7411,33423,7419,33430,7415,33449,7282,33531,7304,33524,7349,33546,7353,33603,7328,33713,7347,33755,7368,33788,7397,33806,7425,33823,7488,33793,7697,33785,7700,33733,7691,33638,7670,33660,7519,33609,7510,33592,7624,33526,7613,33526,7609,33260,7564,33218,7514,33198,7533,33217,7556,33214,7580,33226,7582,33217,7645,33172,7631,33148,7630,33150,7620,33134,7600,33122,7483,33099,7479,33092,7445,33074,7437,33084,7420,33041,7389,32929,7268,32880,7227,32867,7221,32846,7253,32819,7253,32795,7225,32795,7086,32805,7055,32806,7024,32914,7025,32914,7066,32944,7084,32990,7133,33103,7152,33097,7191]]};
  /* Where each lounge sits, same [lat, lon] units */
  var REAL = { ana: [32925, 7612], united: [32944, 8318], delta: [33152, 8140], deltanew: [33126, 8205], fslanai: [33182, 7842],
    plumeria: [33480, 7640], premier: [33362, 7590], alaskahawaiian: [33572, 7642], qantas: [33062, 7990], sakura: [33150, 7968],
    admirals: [33168, 7996], iass: [33130, 7948], korean: [33112, 7938], southwest: [33192, 7962], koolina: [33098, 8008] };
  function P(v, u) { return [(8740 - u) * 1.0241, (v - 32840) * 1.1]; }
  function drawing() {
    function pts(f) { var o = []; for (var i = 0; i < f.length; i += 2) o.push(P(f[i], f[i + 1])); return o; }
    function d(p, close) { return "M" + p.map(function (q) { return q[0].toFixed(1) + " " + q[1].toFixed(1); }).join("L") + (close ? "Z" : ""); }
    function segDist(p, a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0;
      return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); }
    var bld = OSM.terminal.map(function (t) { return pts(t[1]); });
    function toBld(p) { var m = 1e9; bld.forEach(function (r) { for (var i = 0; i < r.length - 1; i++) m = Math.min(m, segDist(p, r[i], r[i + 1])); }); return m; }
    var T = 'font-family="DM Sans, Arial, sans-serif" fill="var(--maplabel)" text-anchor="middle"';
    var H_ = ' stroke="var(--halo)" stroke-width="4" paint-order="stroke" stroke-linejoin="round"';
    var PLANE = "M0-50C4-50 6-44 6-36L6-8 46 10 46 17 6 8 5 34 18 44 18 49 0 45-18 49-18 44-5 34-6 8-46 17-46 10-6-8-6-36C-6-44-4-50 0-50Z";
    var out = '<svg viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">' +
      '<rect width="' + W + '" height="' + H + '" fill="var(--land)"/>';
    /* ramp (apron) */
    out += '<g fill="var(--ramp)">' + OSM.apron.map(function (a) { return '<path d="' + d(pts(a), 1) + '"/>'; }).join("") + '</g>';
    out += '<path d="M0 10H1600" stroke="var(--taxi)" stroke-width="3" fill="none"/><path d="M0 22H1600" stroke="var(--taxi)" stroke-width="1.5" stroke-dasharray="14 10" fill="none"/>';
    /* curbside road and the walkway to Terminal 1 */
    var road = [[33222, 8330], [33306, 7770], [33302, 7720], [33320, 7700], [33500, 7700], [33560, 7695]].map(function (q) { return P(q[0], q[1]); });
    out += '<path d="' + d(road) + '" fill="none" stroke="var(--road)" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="' + d(road) + '" fill="none" stroke="var(--lane)" stroke-width="1.5" stroke-dasharray="12 10"/>';
    /* cultural gardens: green shows through the gap between the lobby and Concourse E */
    var gd = [[33070, 7976], [33152, 7936], [33138, 8082], [33066, 8016]].map(function (q) { return P(q[0], q[1]); });
    out += '<path d="' + d(gd, 1) + '" fill="var(--garden)"/>';
    var trees = "";
    [[33088, 7990], [33100, 8012], [33112, 7972], [33120, 8040], [33132, 7998], [33094, 8030], [33140, 7958], [33126, 8060], [33108, 7990]].forEach(function (q) {
      var p = P(q[0], q[1]); trees += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="6.5"/>'; });
    out += '<g fill="var(--tree)">' + trees + '</g>';
    /* garages */
    var gar = OSM.garage.map(function (g) { return pts(g[1]); });
    out += '<g fill="var(--shade)" transform="translate(4 6)">' + gar.map(function (r) { return '<path d="' + d(r, 1) + '"/>'; }).join("") + '</g>' +
      '<g fill="var(--garage)" stroke="var(--roof-edge)" stroke-width="1.5">' + gar.map(function (r) { return '<path d="' + d(r, 1) + '"/>'; }).join("") + '</g>';
    /* jet bridges, stand lines and parked planes */
    var lines = "", bridges = "", planes = "", placed = [];
    OSM.jet.forEach(function (j, i) {
      var p = pts(j), a = p[0], b = p[p.length - 1], ac = toBld(a) > toBld(b) ? a : b, te = ac === a ? b : a;
      var dx = ac[0] - te[0], dy = ac[1] - te[1], l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      bridges += '<path d="' + d(p) + '"/>';
      lines += '<path d="M' + ac[0].toFixed(1) + ' ' + ac[1].toFixed(1) + 'l' + (dx * 56).toFixed(1) + ' ' + (dy * 56).toFixed(1) + '"/>';
      var big = ac[1] < 130, L = big ? 60 : 44, c = [ac[0] + dx * L * 0.42, ac[1] + dy * L * 0.42];
      if ((i * 7) % 10 < 3 || placed.some(function (q) { return Math.hypot(q[0] - c[0], q[1] - c[1]) < L * 0.85; })) return;
      placed.push(c);
      var ang = Math.atan2(dy, dx) * 180 / Math.PI - 90;
      planes += '<g transform="translate(' + c[0].toFixed(1) + ' ' + c[1].toFixed(1) + ') rotate(' + ang.toFixed(1) + ') scale(' + (L / 100).toFixed(2) + ')"><path d="' + PLANE + '"/></g>';
    });
    out += '<g fill="none" stroke="var(--taxi)" stroke-width="1.5" opacity=".5">' + lines + '</g>';
    out += '<g fill="var(--shade)" transform="translate(5 7)">' + planes + '</g><g fill="var(--plane)" stroke="var(--plane-edge)" stroke-width="2.5">' + planes + '</g>';
    /* terminal buildings with a soft drop shadow */
    out += '<g fill="var(--shade)" transform="translate(5 8)">' + bld.map(function (r) { return '<path d="' + d(r, 1) + '"/>'; }).join("") + '</g>';
    out += '<g fill="none" stroke="var(--bridge-edge)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">' + bridges + '</g>' +
      '<g fill="none" stroke="var(--bridge)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">' + bridges + '</g>';
    out += '<g fill="var(--bldg)" stroke="var(--roof-edge)" stroke-width="2" stroke-linejoin="round">' + bld.map(function (r) { return '<path d="' + d(r, 1) + '"/>'; }).join("") + '</g>';
    /* gate tags sit on the building edge */
    var g = "";
    OSM.gate.forEach(function (q) { var p = P(q[1], q[2]);
      g += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="10.5" fill="var(--bldg)" stroke="var(--gate)" stroke-width="2"/>' +
        '<text x="' + p[0].toFixed(1) + '" y="' + (p[1] + 3.6).toFixed(1) + '" font-size="9.5" font-weight="800" fill="var(--maplabel)" text-anchor="middle">' + q[0] + '</text>'; });
    out += '<g font-family="DM Sans, Arial, sans-serif">' + g + '</g>';
    function lab(v, u, s, size, extra) { var p = P(v, u); return '<text x="' + p[0].toFixed(1) + '" y="' + p[1].toFixed(1) + '" font-size="' + size + '"' + (extra || "") + '>' + s + '</text>'; }
    var t2 = P(33236, 8030), t2a = Math.atan2((33290 - 33200) * 1.1, (8297 - 7744) * 1.0241) * 180 / Math.PI;
    out += '<g ' + T + ' font-weight="800" letter-spacing="1.6"' + H_ + '>' +
      lab(32930, 8455, "DIAMOND HEAD CONCOURSE", 14) + lab(32944, 8455, "Gates G1 to G10", 11, ' font-weight="600" letter-spacing=".5"') +
      lab(32930, 7505, "ʻEWA CONCOURSE", 14) + lab(32944, 7505, "Gates C1 to C9", 11, ' font-weight="600" letter-spacing=".5"') +
      lab(32992, 8030, "CONCOURSE E", 12, ' text-anchor="end"') +
      '<text x="' + t2[0].toFixed(1) + '" y="' + t2[1].toFixed(1) + '" font-size="17" transform="rotate(' + t2a.toFixed(1) + ' ' + t2[0].toFixed(1) + ' ' + t2[1].toFixed(1) + ')">TERMINAL 2</text>' +
      lab(33560, 7728, "TERMINAL 1", 15, ' text-anchor="end"') + lab(33575, 7728, "Gates A1 to A20 · B1 to B5", 10.5, ' font-weight="600" letter-spacing=".5" text-anchor="end"') +
      lab(33116, 8030, "CULTURAL GARDENS", 9.5, ' fill="var(--c-resort)"') +
      lab(33320, 8040, "P  Terminal 2 parking", 11, ' font-weight="700" letter-spacing=".5"') +
      lab(33352, 7805, "P  Terminal 1 parking", 11, ' font-weight="700" letter-spacing=".5"') +
      lab(33250, 8250, "Curbside · Lobbies 4 to 8 · check-in and bags below", 10.5, ' font-weight="600" letter-spacing=".3" text-anchor="start" transform="rotate(' + t2a.toFixed(1) + ' ' + P(33250, 8250).join(" ") + ')"') +
      '</g>' +
      '<g ' + T + ' text-anchor="start" font-size="12" font-weight="700" letter-spacing="2"' + H_ + '>' +
      '<text x="16" y="46">▲ MAKAI · RUNWAYS</text><text x="16" y="988">▼ MAUKA · NIMITZ HWY</text>' +
      '<text x="16" y="372" letter-spacing=".5" font-weight="600">◀ Terminal 3 · Mokulele · shuttle only</text>' +
      '<text x="800" y="988" text-anchor="middle">◀ DIAMOND HEAD          ʻEWA ▶</text></g>';
    return out + '</svg>';
  }

  var CSS = [
    ':host{all:initial;display:block;width:100%;contain:layout;',
    ' --bg:#eef2f6;--surface:#fff;--surface2:#f7f9fb;--text:#1b2430;--muted:#5c6b7d;--line:#e4eaf0;',
    ' --navy:#1b2430;--navy2:#141b24;--coral:#d97040;--coral-ink:#b5552a;--ok:#1f7a55;',
    ' --apron:#e2eaf1;--bldg:#fff;--bldg-edge:#c2cfdb;--garden:#cfe3c8;--road:#cdd6df;--maplabel:#4f6074;--gate:#8a9aab;--taxi:#e2c35a;',
    ' --land:#e7ebe3;--ramp:#d9e0e7;--roof-edge:#b7c4d1;--shade:rgba(27,45,70,.16);--tree:#8fbf86;--lane:#fff;--garage:#eef1f4;--bridge:#f4f6f8;--bridge-edge:#9fb0c1;--plane:#fff;--plane-edge:#aab7c4;--halo:rgba(255,255,255,.88);',
    ' --c-pp:#d97040;--c-air:#2f6f9f;--c-resort:#1f7a55;--c-soon:#a86f0c;',
    ' --shadow:0 1px 2px rgba(16,32,54,.06),0 8px 24px rgba(16,32,54,.06);',
    ' --d:"sofia-pro","Montserrat","DM Sans",Arial,sans-serif;--u:"DM Sans",-apple-system,"Segoe UI",Roboto,Arial,sans-serif;',
    ' font-family:var(--u);font-size:14px;line-height:1.5;color:var(--text);-webkit-font-smoothing:antialiased}',
    ':host(.dark){--bg:#0a121c;--surface:#111f2e;--surface2:#0d1a27;--text:#e9eff6;--muted:#93a5b8;--line:#213347;--ok:#3fce7f;',
    ' --apron:#0f1d2c;--bldg:#1b2f46;--bldg-edge:#2d4867;--garden:#1b3a32;--road:#1a2c3f;--maplabel:#9fb3c8;--gate:#6d849c;--taxi:#6a5a24;',
    ' --land:#0c1823;--ramp:#13212f;--roof-edge:#33506f;--shade:rgba(0,0,0,.35);--tree:#2a5a3e;--lane:#40566d;--garage:#172a3d;--bridge:#2a4058;--bridge-edge:#0b1622;--plane:#c9d4df;--plane-edge:#0b1622;--halo:rgba(12,24,35,.85);',
    ' --c-pp:#e8824c;--c-air:#6fa9d8;--c-resort:#38b878;--c-soon:#e9b44a;--shadow:0 1px 2px rgba(0,0,0,.4),0 8px 24px rgba(0,0,0,.35)}',
    ':host(.full){background:var(--bg)!important;position:fixed!important;inset:0!important;z-index:2147483000!important;width:100vw!important;height:100%!important;margin:0!important;contain:none}',
    '[hidden]{display:none!important}*{box-sizing:border-box}button{font:inherit;color:inherit;cursor:pointer;letter-spacing:normal;text-transform:none}a{color:inherit;text-decoration:none}',
    ':focus-visible{outline:3px solid var(--coral);outline-offset:2px}',
    '.root{display:flex;flex-direction:column;gap:18px}',
    ':host(.full) .root{height:100%;gap:0}:host(.full) .guides-sec{display:none}',
    '.lay{display:grid;grid-template-columns:minmax(0,1fr);gap:16px}',
    ':host(.wide) .lay{grid-template-columns:minmax(290px,370px) minmax(0,1fr)}',
    ':host(.full) .lay{display:block;height:100%}',
    '.side{display:none;flex-direction:column;background:var(--surface);border:1px solid var(--line);border-radius:16px;overflow:hidden;height:min(80vh,760px);min-height:540px;box-shadow:var(--shadow)}',
    ':host(.wide) .side{display:flex}:host(.full) .side{display:none}',
    '.sh{padding:14px 16px 12px;border-bottom:1px solid var(--line);display:flex;flex-direction:column;gap:8px}',
    '.sh>b,.shr>b{font-family:var(--d);font-weight:800;font-size:16px}.shr{display:flex;align-items:center;justify-content:space-between;gap:8px}',
    '.hideside{border:1px solid var(--line);background:var(--surface2);border-radius:999px;padding:5px 11px;font-size:12.5px;font-weight:700;color:var(--muted);display:flex;align-items:center;gap:4px;min-height:32px}.hideside svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}',
    ':host(.wide.nolist) .lay{grid-template-columns:minmax(0,1fr)}:host(.wide.nolist) .side{display:none}.foot .showside{display:none}:host(.wide.nolist) .foot .showside{display:flex}',
    '.sl{flex:1;overflow-y:auto;padding:4px 8px 12px}',
    '.lh{display:flex;justify-content:space-between;align-items:center;padding:10px 10px 4px;font-size:12.5px;color:var(--muted)}.lh b{color:var(--text);font-size:13px}',
    '.havebtn{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;border:1.5px solid var(--line);background:var(--surface2);border-radius:12px;padding:10px 12px;text-align:left;min-height:48px}',
    '.havebtn b{font-size:14px;display:block}.havebtn span span{font-size:12.5px;color:var(--muted)}',
    '.havebtn.on{border-color:var(--ok);background:color-mix(in srgb,var(--ok) 10%,var(--surface))}.havebtn.on span span{color:var(--ok);font-weight:700}',
    '.havebtn svg{width:18px;height:18px;flex:none;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}',
    '.row{display:flex;align-items:center;gap:12px;width:100%;text-align:left;border:0;background:transparent;border-radius:12px;padding:10px;min-height:58px}',
    '.row:hover,.row.hov{background:var(--surface2)}',
    '.row.sel{background:color-mix(in srgb,var(--coral) 12%,var(--surface));box-shadow:inset 0 0 0 2px var(--coral)}',
    '.row.off{display:none}.row.no{opacity:.5}',
    '.row .dt{flex:none;width:32px;height:32px;border-radius:50%;background:var(--c);display:grid;place-items:center;box-shadow:0 0 0 2px #fff;position:relative}',
    '.row.soon .dt{background:var(--surface);box-shadow:0 0 0 2px var(--c)}.row.soon .dt svg{fill:var(--c)}',
    '.row .dt svg{width:17px;height:17px;fill:#fff}',
    '.row .nm{flex:1;min-width:0;display:flex;flex-direction:column}',
    '.row .nm b{font-size:14.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.row .nm small{font-size:12.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.row .nm em{font-style:normal;font-size:12px;font-weight:700;color:var(--ok);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.row .rt{flex:none;font-size:12px;font-weight:700;color:var(--muted);font-variant-numeric:tabular-nums}.row .rt.top{color:var(--coral-ink)}',
    '.ck{position:absolute;right:-5px;top:-5px;width:16px;height:16px;border-radius:50%;background:var(--ok);box-shadow:0 0 0 2px var(--surface);display:grid;place-items:center}',
    '.ck svg{width:10px!important;height:10px!important;fill:none!important;stroke:#fff;stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round}',
    /* map widget */
    '.w{position:relative;background:var(--surface);border:1px solid var(--line);border-radius:16px;overflow:hidden;height:min(80vh,760px);min-height:540px;display:flex;flex-direction:column;-webkit-tap-highlight-color:transparent;box-shadow:var(--shadow)}',
    ':host(.full) .w{height:100vh;height:100dvh;min-height:0;border-radius:0;border:0}',
    '.top{display:flex;align-items:center;gap:12px;padding:12px 14px 10px;flex:none;flex-wrap:wrap;border-bottom:1px solid var(--line)}',
    ':host(.full) .top{padding-top:calc(12px + env(safe-area-inset-top,0px))}',
    '.ttl{display:flex;flex-direction:column;line-height:1.1}.ttl b{font-family:var(--d);font-weight:800;font-size:18px}.ttl span{font-size:12px;color:var(--muted);margin-top:3px}',
    '.chips{display:flex;gap:6px;flex-basis:100%;overflow-x:auto;scrollbar-width:none;max-width:100%}.chips::-webkit-scrollbar{display:none}',
    '.chip{border:1.5px solid var(--line);background:var(--surface);border-radius:999px;padding:7px 12px;font-size:13px;font-weight:700;white-space:nowrap;display:flex;align-items:center;gap:6px;min-height:36px}',
    '.chip{flex-shrink:0}.achips{display:flex;align-items:center;gap:6px;flex-basis:100%;overflow-x:auto;scrollbar-width:none;padding-top:2px}.achips::-webkit-scrollbar{display:none}',
    '.achips-l{font-size:12px;font-weight:800;color:var(--muted);white-space:nowrap;margin-right:2px}.chip.acc{border-style:dashed;min-height:32px;padding:5px 11px}.chip.acc[aria-pressed=true]{border-style:solid}',
    '.chip i{width:9px;height:9px;border-radius:50%;background:var(--c)}.chip em{font-style:normal;font-size:11.5px;opacity:.7}',
    '.chip[aria-pressed=true]{background:var(--navy);color:#fff;border-color:var(--navy)}:host(.dark) .chip[aria-pressed=true]{background:#fff;color:var(--navy2);border-color:#fff}',
    '.map{position:relative;flex:1;overflow:hidden;background:var(--apron);touch-action:pan-y;cursor:grab;outline:none}',
    ':host(.full) .map{touch-action:none}.map.drag{cursor:grabbing}.map:focus-visible{box-shadow:inset 0 0 0 3px var(--coral)}',
    '.layer{position:absolute;left:0;top:0;transform-origin:0 0;will-change:transform}.layer svg{display:block;width:100%;height:100%}',
    '.pins{position:absolute;inset:0;pointer-events:none}',
    '.pin{position:absolute;left:0;top:0;pointer-events:auto;border:0;background:none;padding:0;display:flex;align-items:center;transition:opacity .18s}',
    '.dot{width:30px;height:30px;border-radius:50%;background:var(--c);display:grid;place-items:center;box-shadow:0 0 0 2.5px #fff,0 4px 10px rgba(10,20,34,.35);flex:none;position:relative;z-index:1}',
    '.pin.soon .dot{background:var(--surface);box-shadow:0 0 0 2.5px var(--c),0 4px 10px rgba(10,20,34,.25)}.pin.soon .dot svg{fill:var(--c)}',
    '.dot svg{width:17px;height:17px;fill:#fff}.pin .ck{display:none}.pin.ok .ck{display:grid}',
    '.lab{background:var(--surface);color:var(--text);font-weight:700;font-size:12.5px;line-height:1.15;padding:6px 10px 6px 18px;margin-left:-13px;border-radius:0 999px 999px 0;white-space:nowrap;box-shadow:0 4px 12px rgba(10,20,34,.22);max-width:210px;overflow:hidden;text-overflow:ellipsis}',
    '.pin.ok .lab{box-shadow:0 0 0 2px var(--ok),0 4px 12px rgba(10,20,34,.22)}',
    '.pin.nolab .lab{display:none}.pin.left{flex-direction:row-reverse}.pin.left .lab{margin:0 -13px 0 0;padding:6px 18px 6px 10px;border-radius:999px 0 0 999px}',
    '.pin.dim{opacity:.22}',
    '.pin.sel .dot,.pin.hov .dot{box-shadow:0 0 0 3px #fff,0 0 0 7px var(--c),0 6px 16px rgba(10,20,34,.4)}.pin.sel .lab{background:var(--c);color:#fff}',
    '.pin.pulse .dot::after{content:"";position:absolute;inset:-4px;border-radius:50%;border:3px solid var(--c);animation:pl 1.3s ease-out infinite}',
    '@keyframes pl{to{transform:scale(2.4);opacity:0}}',
    '.pin:focus-visible{outline:none}.pin:focus-visible .dot{box-shadow:0 0 0 3px #fff,0 0 0 6px var(--coral)}',
    '.ctl{position:absolute;right:12px;top:12px;display:flex;flex-direction:column;gap:8px;z-index:3}',
    '.btn{width:44px;height:44px;border-radius:12px;border:0;background:var(--navy);display:grid;place-items:center;box-shadow:0 4px 14px rgba(10,20,34,.3)}',
    '.btn svg{width:22px;height:22px;fill:none;stroke:#fff;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}.btn:hover{background:var(--navy2)}',
    '.quick{position:absolute;left:12px;top:12px;display:flex;gap:8px;z-index:3;flex-wrap:wrap;max-width:calc(100% - 80px)}',
    '.q{display:flex;align-items:center;gap:7px;border:0;border-radius:999px;padding:7px 13px 7px 7px;background:var(--navy);color:#fff;font-weight:700;font-size:13px;box-shadow:0 4px 14px rgba(10,20,34,.3);min-height:38px}',
    '.q span{width:24px;height:24px;border-radius:50%;background:var(--c);display:grid;place-items:center}.q span svg{width:14px;height:14px;fill:#fff}.q.on{background:var(--ok)}',
    '.minebar{position:absolute;left:50%;top:60px;transform:translateX(-50%);z-index:3;display:flex;align-items:center;gap:8px;background:var(--ok);color:#fff;border-radius:999px;padding:6px 6px 6px 14px;font-weight:700;font-size:13px;box-shadow:0 6px 18px rgba(10,20,34,.3);white-space:nowrap;max-width:calc(100% - 24px)}',
    ':host(.dark) .minebar{color:#0a121c}',
    '.minebar button{border:0;background:rgba(255,255,255,.22);color:inherit;border-radius:999px;padding:6px 11px;font-weight:700;font-size:12.5px;min-height:32px}',
    '.hint{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:rgba(20,27,36,.86);color:#fff;padding:12px 18px;border-radius:14px;font-weight:600;font-size:14px;text-align:center;pointer-events:none;opacity:0;transition:opacity .25s;z-index:4;max-width:80%}.hint.on{opacity:1}',
    '.card{position:absolute;z-index:5;background:var(--surface);color:var(--text);border:1px solid var(--line);border-radius:16px;box-shadow:0 18px 40px rgba(10,20,34,.3);padding:16px 18px;left:12px;bottom:12px;width:min(380px,calc(100% - 24px));max-height:calc(100% - 24px);overflow:auto;transform:translateY(16px);opacity:0;pointer-events:none;transition:transform .22s ease,opacity .22s ease}',
    '.card.on{transform:none;opacity:1;pointer-events:auto}',
    '.card .cat{display:inline-flex;align-items:center;gap:6px;font-size:11.5px;font-weight:700;letter-spacing:.06em;color:var(--c);text-transform:uppercase}.card .cat i{width:8px;height:8px;border-radius:50%;background:var(--c)}',
    '.card h3{font-family:var(--d);font-weight:800;font-size:21px;line-height:1.15;margin:6px 40px 4px 0;color:var(--text);letter-spacing:normal;text-transform:none}',
    '.card .meta{font-size:13px;color:var(--muted);display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center}.card .meta .stars{color:var(--coral-ink);font-weight:700}',
    ':host(.dark) .card .meta .stars,:host(.dark) .row .rt.top{color:#f2b84b}',
    '.card p{margin:10px 0 0;font-size:14px;line-height:1.5;color:var(--text)}.card .nt{color:var(--muted);font-size:13px;margin-top:6px}',
    '.card .yes{margin-top:10px;border-radius:12px;padding:10px 12px;background:color-mix(in srgb,var(--ok) 12%,var(--surface));border:1px solid color-mix(in srgb,var(--ok) 40%,var(--line));font-size:13.5px}.card .yes b{color:var(--ok)}',
    '.card .yes.not{background:var(--surface2);border-color:var(--line)}',
    '.acc{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}.acc span{font-size:12px;font-weight:600;background:var(--surface2);border:1px solid var(--line);border-radius:999px;padding:3px 10px}',
    '.card .rowb{display:flex;gap:8px;margin-top:14px;flex-wrap:wrap}',
    '.card .a{border:0;border-radius:999px;padding:10px 15px;font-weight:700;font-size:13px;background:var(--coral);color:#fff;display:inline-flex;align-items:center;gap:6px;min-height:42px}',
    '.card .a.alt{background:var(--surface2);color:var(--text);border:1px solid var(--line)}.card .a svg{width:14px;height:14px;fill:currentColor}',
    '.card .x{position:absolute;right:10px;top:10px;width:36px;height:36px;border-radius:50%;border:1px solid var(--line);background:var(--surface2);font-size:20px;line-height:1;color:var(--text)}',
    '.list,.pick{position:absolute;z-index:6;inset:0;background:var(--surface);overflow:auto;padding:16px 16px 24px;transform:translateY(100%);transition:transform .28s ease;visibility:hidden}',
    '.list.on,.pick.on{transform:none;visibility:visible}',
    '.list h4,.pick h4{font-family:var(--d);font-weight:800;font-size:22px;margin:4px 0;color:var(--text)}',
    '.grp{font-size:11.5px;font-weight:700;letter-spacing:.08em;color:var(--muted);text-transform:uppercase;margin:16px 4px 6px}',
    '.close{position:sticky;top:0;float:right;border:0;background:var(--navy);color:#fff;border-radius:999px;padding:9px 15px;font-weight:700;z-index:2;min-height:40px}',
    '.pick .lead{margin:0 0 4px;color:var(--muted);font-size:13.5px;max-width:56ch}',
    '.hv{display:flex;flex-wrap:wrap;gap:8px}',
    '.hv button{border:1.5px solid var(--line);background:var(--surface);border-radius:12px;padding:9px 12px;font-weight:700;font-size:13.5px;min-height:44px;display:inline-flex;align-items:center;gap:8px;text-align:left}',
    '.hv button small{font-size:11px;font-weight:700;color:var(--ok)}',
    '.hv button i{width:18px;height:18px;border-radius:6px;border:1.5px solid var(--line);display:grid;place-items:center;flex:none}',
    '.hv button i svg{width:12px;height:12px;fill:none;stroke:#fff;stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round;opacity:0}',
    '.hv button[aria-pressed=true]{border-color:var(--ok);background:color-mix(in srgb,var(--ok) 10%,var(--surface))}',
    '.hv button[aria-pressed=true] i{background:var(--ok);border-color:var(--ok)}.hv button[aria-pressed=true] i svg{opacity:1}',
    '.pick .res{position:sticky;bottom:-24px;margin:18px -16px -24px;padding:12px 16px calc(14px + env(safe-area-inset-bottom,0px));background:var(--surface);border-top:1px solid var(--line);display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between}',
    '.pick .res b{font-size:14px}.pick .res span{display:flex;gap:8px}',
    '.pick .res .go{border:0;background:var(--ok);color:#fff;border-radius:999px;padding:10px 16px;font-weight:800;font-size:13.5px;min-height:44px}',
    ':host(.dark) .pick .res .go{color:#0a121c}',
    '.pick .res .clr{border:1px solid var(--line);background:var(--surface2);border-radius:999px;padding:10px 14px;font-weight:700;font-size:13px;min-height:44px}',
    '.fine{font-size:12px;color:var(--muted);margin:12px 0 0;max-width:110ch}',
    '.foot{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 14px;font-size:12px;color:var(--muted);flex:none;border-top:1px solid var(--line)}',
    '.foot button{border:0;background:var(--coral);color:#fff;border-radius:999px;padding:8px 14px;font-weight:800;font-size:13px;display:flex;gap:6px;align-items:center;min-height:38px}',
    '.foot button svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round}',
    ':host(.wide) .foot [data-a=list]{display:none}',
    '.tabs{display:none}.explore{display:none}.grab{display:none}',
    /* phone: the Fall Fest pattern */
    ':host(.ph) .w{height:auto;min-height:0}:host(.ph) .map{flex:none;aspect-ratio:16/11}:host(.ph.full) .w{height:100vh;height:100dvh}:host(.ph.full) .map{flex:1;aspect-ratio:auto}',
    ':host(.ph) .chips{display:none;margin-left:0;width:100%;padding-bottom:2px}:host(.ph.full) .chips{display:flex}',
    ':host(.ph) .quick,:host(.ph) .foot,:host(.ph) .hint{display:none!important}',
    ':host(.ph:not(.full)) .minebar{display:none}:host(.ph.full) .minebar{top:auto;bottom:12px}',
    ':host(.ph) .ctl{right:10px;top:10px;display:none}:host(.ph.full) .ctl{display:flex}:host(.ph) .ctl [data-a=in],:host(.ph) .ctl [data-a=out]{display:none}',
    ':host(.ph) .dot{width:28px;height:28px}:host(.ph) .dot svg{width:16px;height:16px}',
    ':host(.ph.full) .dot{width:32px;height:32px}:host(.ph.full) .dot svg{width:18px;height:18px}:host(.ph.full) .lab{font-size:13.5px;padding:7px 12px 7px 18px}:host(.ph.full) .pin.left .lab{padding:7px 18px 7px 12px}',
    ':host(.ph) .explore{display:flex;position:absolute;left:50%;bottom:12px;transform:translateX(-50%);z-index:4;border:0;border-radius:999px;background:var(--coral);color:#fff;font-weight:800;font-size:14px;padding:11px 17px;gap:7px;align-items:center;white-space:nowrap;box-shadow:0 8px 22px rgba(10,20,34,.4);min-height:44px}',
    '.explore svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}:host(.ph.full) .explore{display:none}',
    ':host(.ph) .tabs{display:grid;grid-template-columns:repeat(4,1fr);flex:none;background:var(--navy2);padding:6px 4px calc(6px + env(safe-area-inset-bottom,0px))}',
    '.tab{border:0;background:none;display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px 2px;font-size:11.5px;font-weight:700;color:#e9eff6;min-height:54px;border-radius:12px}',
    '.tab:active{background:#1b2f4c}.tab span{width:30px;height:30px;border-radius:50%;background:var(--c);display:grid;place-items:center}',
    '.tab span svg{width:17px;height:17px;fill:#fff}.tab span svg.ln{fill:none;stroke:#fff;stroke-width:2.6;stroke-linecap:round}',
    ':host(.ph) .card{left:0;right:0;bottom:0;width:auto;max-height:72%;border-radius:20px 20px 0 0;border-width:1px 0 0;padding:10px 18px 18px;transform:translateY(105%);opacity:1}',
    ':host(.ph) .card.on{transform:none}:host(.ph) .card .grab{display:block;width:44px;height:5px;border-radius:3px;background:var(--line);margin:0 auto 10px}',
    ':host(.ph) .card h3{font-size:22px}:host(.ph) .card .a{padding:12px 16px;font-size:14px}:host(.ph) .card .x{top:16px;right:14px}',
    '@media (max-height:500px) and (orientation:landscape){',
    ' :host(.full) .ttl span,:host(.full) .chips,:host(.full) .achips{display:none}:host(.full) .top{padding-block:8px}',
    ' :host(.full) .tabs{display:grid;grid-template-columns:repeat(4,1fr);background:var(--navy2);padding:2px 4px calc(2px + env(safe-area-inset-bottom,0px))}:host(.full) .tab{flex-direction:row;justify-content:center;min-height:40px;gap:8px}:host(.full) .tab span{width:26px;height:26px}',
    ' :host(.full) .foot,:host(.full) .quick{display:none!important}',
    ' :host(.full) .card{left:auto;right:12px;bottom:12px;width:min(380px,60%);border-radius:18px;max-height:calc(100% - 24px)}}',
    /* Dec 16 redesign: one side panel (how you get in, then the lounges, then a lounge's details), legend on the map */
    '.side{display:none;flex-direction:column;background:var(--surface);border:1px solid var(--line);border-radius:18px;overflow:hidden;height:min(80vh,760px);min-height:540px;box-shadow:var(--shadow)}',
    '.sbar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:13px 14px 13px 18px;flex:none;background:var(--navy);color:#fff}:host(.dark) .sbar{background:#1b2f46}',
    '.sbar .icb{background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.22);color:#fff}.sbar .icb:hover{background:rgba(255,255,255,.2)}',
    '.sbar b{font-family:var(--d);font-weight:800;font-size:17px}',
    '.icb{width:34px;height:34px;border-radius:10px;border:1px solid var(--line);background:var(--surface2);display:grid;place-items:center;flex:none;color:var(--muted)}.icb:hover{color:var(--text)}',
    '.icb svg,.howh .chev svg,.back svg,.legend svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}',
    '.sscroll{flex:1;overflow-y:auto;overscroll-behavior:contain}',
    '.how{margin:12px 12px 4px;border:1px solid var(--line);border-radius:14px;background:var(--surface2)}',
    '.how.on{border-color:color-mix(in srgb,var(--ok) 45%,var(--line));background:color-mix(in srgb,var(--ok) 6%,var(--surface))}',
    '.howh{width:100%;border:0;background:none;display:flex;align-items:center;gap:12px;padding:12px 12px 12px 14px;text-align:left;border-radius:14px}',
    '.howh .ico{width:36px;height:36px;border-radius:11px;background:var(--navy);display:grid;place-items:center;flex:none}.how.on .howh .ico{background:var(--ok)}',
    '.howh .ico svg{width:19px;height:19px;fill:#fff}',
    '.howh .tx{flex:1;min-width:0;display:flex;flex-direction:column}.howh .tx b{font-size:15px;font-weight:800;line-height:1.25}',
    '.howh .tx small{font-size:12.5px;color:var(--muted);line-height:1.35}.how.on .howh .tx small{color:var(--ok);font-weight:700}',
    '.howh .chev{flex:none;color:var(--muted);transition:transform .2s}.how.open .howh .chev{transform:rotate(180deg)}',
    '.howb{display:none;padding:0 14px 14px}.how.open .howb{display:block}',
    '.pg{font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin:12px 0 7px}.pg:first-child{margin-top:2px}',
    '.pc{display:flex;flex-wrap:wrap;gap:6px}',
    '.pc button{border:1.5px solid var(--line);background:var(--surface);border-radius:999px;padding:5px 10px;font-size:12.5px;font-weight:700;min-height:32px;display:inline-flex;align-items:center;gap:5px;line-height:1.2;text-align:left}',
    '.pc button:hover{border-color:var(--muted)}',
    '.pc button i{display:none;width:15px;height:15px;border-radius:50%;background:var(--ok);place-items:center}.pc button i svg{width:10px;height:10px;fill:none;stroke:#fff;stroke-width:3.6;stroke-linecap:round;stroke-linejoin:round}',
    '.pc button[aria-pressed=true]{border-color:var(--ok);background:color-mix(in srgb,var(--ok) 12%,var(--surface));color:var(--text)}.pc button[aria-pressed=true] i{display:grid}',
    '.pc button small{font-size:10.5px;color:var(--ok);font-weight:800}',
    '.howf{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:12px}',
    '.howf .fine{margin:0;font-size:11.5px}',
    '.lnk{border:0;background:none;padding:4px 2px;font-weight:700;font-size:12.5px;color:var(--coral-ink);text-decoration:underline;text-underline-offset:3px;white-space:nowrap}',
    '.lhd{display:flex;align-items:baseline;justify-content:space-between;padding:14px 18px 4px;font-size:12.5px;color:var(--muted)}.lhd b{color:var(--text);font-size:13.5px}',
    '.slist{padding:0 8px 12px}',
    '.slist .grp{margin:12px 10px 4px}',
    '.row .ac{font-size:12px;font-weight:700;color:var(--ok);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.detail{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:14px 18px 20px}',
    '.back{border:0;background:none;padding:2px 0;font-weight:700;font-size:13px;color:var(--muted);display:inline-flex;align-items:center;gap:4px;margin-bottom:10px}.back:hover{color:var(--text)}',
    /* lounge details, used in the side panel and in the pop-up card */
    '.dv .cat{display:inline-flex;align-items:center;gap:6px;font-size:11.5px;font-weight:800;letter-spacing:.07em;color:var(--c);text-transform:uppercase}.dv .cat i{width:8px;height:8px;border-radius:50%;background:var(--c)}',
    '.dv h3{font-family:var(--d);font-weight:800;font-size:23px;line-height:1.15;margin:6px 34px 6px 0;color:var(--text);letter-spacing:normal;text-transform:none}',
    '.dv .where{display:flex;gap:7px;align-items:flex-start;font-size:14px;font-weight:600;color:var(--text)}.dv .where svg{width:16px;height:16px;fill:var(--c);flex:none;margin-top:2px}',
    '.dv .meta{font-size:13px;color:var(--muted);margin:3px 0 0 23px}.dv .meta b{color:var(--coral-ink)}:host(.dark) .dv .meta b{color:#f2b84b}',
    '.gin{margin-top:14px;border:1px solid var(--line);border-radius:14px;overflow:hidden}',
    '.gin h4,.dv h5{margin:0;font-family:var(--d);font-weight:800;font-size:15px;color:var(--text);letter-spacing:normal;text-transform:none}',
    '.gin h4{padding:11px 14px;background:var(--navy);color:#fff}:host(.dark) .gin h4{background:#1b2f46}.gin{border-color:var(--navy)}',
    '.gin .you{margin:12px 14px 0;padding:9px 12px;border-radius:10px;background:color-mix(in srgb,var(--ok) 14%,var(--surface));color:var(--text);font-size:13.5px;line-height:1.4}.gin .you b{color:var(--ok)}',
    '.gin .you.no{background:var(--surface2);color:var(--muted)}',
    '.ways{list-style:none;margin:0;padding:6px 14px 4px}',
    '.ways li{display:flex;gap:10px;padding:8px 0;border-top:1px solid var(--line);font-size:13.5px;line-height:1.4}.ways li:first-child{border-top:0}',
    '.ways li .k{flex:none;width:20px;height:20px;border-radius:50%;background:color-mix(in srgb,var(--c) 16%,var(--surface));display:grid;place-items:center;margin-top:1px}',
    '.ways li .k svg{width:11px;height:11px;fill:none;stroke:var(--c);stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round}',
    '.ways li b{display:block;font-weight:700}.ways li small{display:block;color:var(--muted);font-size:12.5px}',
    '.ways li.mine b{color:var(--ok)}',
    '.must{display:flex;gap:9px;margin:4px 14px 14px;padding:10px 12px;border-radius:10px;background:color-mix(in srgb,#e9b44a 18%,var(--surface));font-size:13px;font-weight:600;line-height:1.4;color:var(--text)}',
    '.must svg{width:17px;height:17px;flex:none;fill:#a86f0c;margin-top:1px}',
    '.dv h5{margin-top:16px}.dv p{margin:6px 0 0;font-size:14px;line-height:1.55;color:var(--text)}',
    '.dv .a{margin-top:16px;border:0;border-radius:999px;padding:11px 18px;font-weight:800;font-size:13.5px;background:var(--coral);color:#fff;display:inline-flex;align-items:center;gap:7px;min-height:44px}.dv .a svg{width:14px;height:14px;fill:currentColor}',
    /* map legend: also the filter */
    '.legend{position:absolute;left:12px;bottom:12px;z-index:3;display:flex;gap:4px;padding:4px;background:color-mix(in srgb,var(--surface) 94%,transparent);border:1px solid var(--line);border-radius:999px;box-shadow:0 6px 18px rgba(10,20,34,.16);max-width:calc(100% - 24px);overflow-x:auto;scrollbar-width:none;backdrop-filter:blur(6px)}',
    '.legend::-webkit-scrollbar{display:none}',
    '.legend .chip{border:0;background:transparent;min-height:32px;padding:5px 11px;font-size:12.5px}.legend .chip:hover{background:var(--surface2)}',
    '.legend .chip[aria-pressed=true]{background:var(--navy);color:#fff}:host(.dark) .legend .chip[aria-pressed=true]{background:#fff;color:var(--navy2)}',
    ':host(.ph:not(.full)) .legend{display:none}:host(.ph.full) .legend{bottom:12px}',
    '.mapside{display:none}:host(.wide.nolist:not(.full)) .mapside{display:flex}',
    '.mapside{position:absolute;left:12px;top:12px;z-index:3;align-items:center;gap:7px;border:0;border-radius:999px;padding:8px 14px;background:var(--navy);color:#fff;font-weight:800;font-size:13px;box-shadow:0 4px 14px rgba(10,20,34,.3);min-height:38px}',
    '.mapside svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round}',
    ':host(.wide:not(.full)) .quick [data-q=mine],:host(.wide:not(.full)) .quick [data-q=pp],:host(.wide:not(.full)) .minebar{display:none!important}',
    ':host(.wide.nolist:not(.full)) .card{max-height:calc(100% - 74px)}',
    ':host(.wide.nolist:not(.full)) .quick{left:auto;right:70px}',
    '.card .dv h3{font-size:21px}',
    /* guide cards */
    '.guides-sec h2{font-family:var(--d);font-weight:800;font-size:22px;margin:4px 0 10px;color:var(--text);letter-spacing:normal;text-transform:none}.guides-sec h2 span{color:var(--coral)}',
    '.guides{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}',
    ':host(.mid) .guides{grid-template-columns:repeat(2,minmax(0,1fr))}:host(.ph) .guides{grid-template-columns:minmax(0,1fr)}',
    '.g{text-align:left;border:1px solid var(--line);background:var(--surface);border-radius:16px;padding:16px;display:flex;flex-direction:column;gap:8px;min-height:150px;transition:transform .15s ease;box-shadow:var(--shadow)}',
    '.g:hover{transform:translateY(-2px)}.g .ib{width:40px;height:40px;border-radius:12px;background:var(--c);display:grid;place-items:center}.g .ib svg{width:22px;height:22px;fill:#fff}',
    '.g h3{font-family:var(--d);font-weight:800;font-size:16px;margin:2px 0 0;line-height:1.2;color:var(--text);letter-spacing:normal;text-transform:none}',
    '.g p{margin:0;color:var(--muted);font-size:13.5px}',
    '.g .go{margin-top:auto;font-weight:800;font-size:13px;color:var(--coral-ink);display:inline-flex;gap:6px;align-items:center}:host(.dark) .g .go{color:var(--coral)}.g .go svg{width:14px;height:14px;fill:currentColor}',
    /* Dec 25 (Scottie): the list sits under the map, so the map gets the full width */
    ':host(.wide) .lay,:host(.mid) .lay,:host(.wide.nolist) .lay{grid-template-columns:minmax(0,1fr)}:host(.wide:not(.full)) .side,:host(.mid:not(.full)) .side{display:flex;height:auto;min-height:0}',
    ':host(.wide) .sscroll,:host(.mid) .sscroll{overflow:visible}:host(.wide) .slist,:host(.mid) .slist{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:2px 10px;padding:0 12px 14px}.slist .grp{grid-column:1/-1}.slist .row.off{display:none}.row .rt.top{display:block;padding:0;border:0}',
    '.sbar .icb,:host .mapside{display:none!important}:host(.mid) .foot [data-a=list]{display:none}:host(.full) .foot [data-a=list]{display:flex!important}',
    ':host(.wide:not(.full)) .quick [data-q=mine],:host(.wide:not(.full)) .quick [data-q=pp]{display:flex!important}:host(.wide:not(.full)) .minebar:not([hidden]){display:flex!important}',
    ':host(.is3) .layer{visibility:hidden}:host(.is3) .map{cursor:grab;user-select:none;-webkit-user-select:none}:host(.is3) .map.drag,:host(.is3) .map.drag *{cursor:grabbing!important}.pin,.pin *{-webkit-user-drag:none;user-select:none;-webkit-user-select:none}:host(.is3) .minebar{top:auto;bottom:66px}',
    /* Dec 26 (Scottie): the map is the star. Picking a lounge shows one slim bar on the map; the details open under the map.
       On phones and in full screen, Details slides the full card up and it slides back down. */
    '.card:not(.open){left:50%;right:auto;bottom:12px;width:max-content;max-width:min(560px,calc(100% - 24px));max-height:none;overflow:visible;padding:8px 8px 8px 12px;border-radius:999px;transform:translate(-50%,16px);opacity:0}.card.on:not(.open){transform:translate(-50%,0);opacity:1}',
    '.mini{display:flex;align-items:center;gap:10px;--c:var(--navy)}.mini .pic{flex:none;width:34px;height:34px;border-radius:50%;background:var(--c);display:grid;place-items:center}.mini .pic svg{width:18px;height:18px;fill:#fff}.mini .t{flex:1 1 auto;min-width:0;line-height:1.25}.mini b{display:block;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mini small{display:block;font-size:12.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.mini .more{flex:none;border:0;border-radius:999px;background:#fde7da;color:#9c3f12;font-weight:800;font-size:13.5px;min-height:44px;padding:0 16px}.card .mini .x{position:static;flex:none;width:44px;height:44px}',
    '.card.open .mini{display:none}.card:not(.open) .grab,.card:not(.open)>.x,.card:not(.open)>.dv{display:none!important}:host(.picked) .legend{visibility:hidden}',
    ':host(.ph) .card:not(.open){left:8px;right:8px;bottom:8px;width:auto;max-width:none;border:1px solid var(--line);border-radius:18px;padding:8px 8px 8px 12px;transform:translateY(130%);opacity:1}:host(.ph) .card.on:not(.open){transform:none}',
    '.under{background:var(--surface);color:var(--text);border:1.5px solid var(--coral);border-radius:16px;padding:18px 20px 20px;position:relative}.under .x{position:absolute;right:12px;top:12px;width:44px;height:44px;border-radius:50%;border:1px solid var(--line);background:var(--surface2);font-size:20px;color:var(--text)}:host(.ph) .under,:host(.full) .under{display:none}',
    ':host(.wide:not(.full)) .under .dv{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:26px;grid-auto-rows:min-content}:host(.wide:not(.full)) .under .dv>*{grid-column:1}:host(.wide:not(.full)) .under .dv>.gin{grid-column:2;grid-row:1/span 8;margin:0 40px 0 0}:host(.wide:not(.full)) .under .dv>a.a{justify-self:start}',
    ':host(.ph) .mini .pic{display:none}:host(.ph) .card:not(.open){padding-left:16px}',
    /* 3D view */
    '.gl3,.ov3{position:absolute;inset:0;width:100%;height:100%;opacity:0;visibility:hidden;transition:opacity .35s}.ov3{pointer-events:none}.gl3{outline:none;touch-action:pan-y}:host(.full) .gl3{touch-action:none}',
    ':host(.is3) .gl3,:host(.is3) .ov3{opacity:1;visibility:visible}:host(.is3) .quick{display:none!important}:host(.is3) .lab{box-shadow:0 2px 8px rgba(10,20,34,.3)}',
    '.see3{position:absolute;right:12px;bottom:12px;z-index:3;border:2px solid #fff;border-radius:999px;background:#fde7da;color:#9c3f12;font-weight:800;font-size:15px;min-height:48px;padding:0 20px;box-shadow:0 8px 22px rgba(10,20,34,.32);display:flex;align-items:center;gap:8px}.see3 i{font-style:normal;font-size:11.5px;background:#9c3f12;color:#fff;border-radius:6px;padding:2px 7px}.see3[disabled]{opacity:.85}',
    ':host(.is3) .see3,:host(.ph:not(.full)) .see3{display:none}:host(.ph.full) .see3{right:auto;left:12px;top:12px;bottom:auto}',
    '.bar3{position:absolute;left:12px;top:12px;z-index:3;display:none;flex-wrap:wrap;gap:8px;max-width:calc(100% - 80px)}:host(.is3) .bar3{display:flex}:host(.is3.wide.nolist:not(.full)) .bar3{top:60px}',
    '.seg3{display:flex;background:var(--navy);border-radius:12px;padding:3px;box-shadow:0 4px 14px rgba(10,20,34,.3)}.seg3 button{border:0;background:none;color:#dbe3eb;font-weight:700;font-size:13.5px;min-height:38px;padding:0 11px;border-radius:9px}.seg3 button[aria-pressed=true]{background:#fff;color:#1b2430}',
    '.bar3 select,.tour3{font:inherit;font-size:13.5px;font-weight:700;min-height:44px;border-radius:12px;padding:0 12px;box-shadow:0 4px 14px rgba(10,20,34,.3)}.bar3 select{border:0;background:var(--surface);color:var(--text)}.tour3{border:0;background:#fde7da;color:#9c3f12;font-weight:800}',
    '.near3{flex-basis:100%;margin:0;justify-self:start;background:var(--surface);color:var(--text);border-radius:12px;padding:8px 12px;font-size:13.5px;line-height:1.4;box-shadow:0 4px 14px rgba(10,20,34,.25);max-width:430px}',
    '.turn{display:none}:host(.is3) .turn{display:grid}' +
    ':host(.ph.is3) .card{max-height:54%}:host(.mid.is3) .card{max-height:62%}',
    ':host(.ph) .seg3 button{font-size:12.5px;padding:0 8px}:host(.ph) .bar3{gap:6px;max-width:calc(100% - 72px)}:host(.ph) .bar3 select,:host(.ph) .tour3{font-size:12.5px;padding:0 9px}:host(.ph) .near3{font-size:12.5px}',
    '.lock3{position:absolute;inset:0;margin:auto;width:min(400px,calc(100% - 28px));height:max-content;z-index:7;background:#1b2430;color:#fff;border-radius:18px;padding:22px 24px;box-shadow:0 18px 50px rgba(10,20,34,.5)}.lock3 h3{font-family:var(--d);font-weight:800;font-size:21px;line-height:1.2;margin:0 40px 8px 0}.lock3 p{margin:0 0 16px;font-size:15px;line-height:1.5}.lock3 a{display:inline-flex;align-items:center;min-height:46px;padding:0 18px;border-radius:12px;background:#fde7da;color:#9c3f12;font-weight:800}.lock3 .x{position:absolute;right:10px;top:10px;width:40px;height:40px;border:0;border-radius:50%;background:rgba(255,255,255,.12);color:#fff;font-size:22px;line-height:1}',
    '@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}'
  ].join("");

  function mount(host, opts) {
    if (!host || host.shadowRoot) return null;
    opts = opts || {};
    var SITE = opts.site || "", D3 = opts.d3 || null, g3 = null, is3 = false, busy3 = false, tour = 0;
    var L = (opts.lounges || []).map(function (l) {
      return { id: l.id, name: l.name, op: l.op, t: l.t, gate: l.gate, r: l.r, url: l.url, access: l.access || [], blurb: l.blurb, note: l.note,
        cat: catOf(l), short: SHORT[l.id], px: REAL[l.id] ? P(REAL[l.id][0], REAL[l.id][1])[0] : l.x / 100 * W, py: REAL[l.id] ? P(REAL[l.id][0], REAL[l.id][1])[1] : l.y / 100 * H, p: l.soon ? 3 : (PRI[l.id] || 1) };
    });
    var byId = {}; L.forEach(function (l) { byId[l.id] = l; });
    var topR = Math.max.apply(null, L.map(function (l) { return l.r || 0; }));
    var HV = {}; HAVE.forEach(function (g) { g.items.forEach(function (i) { HV[i.id] = i; }); });

    var have = {}, wal = {};
    try { (JSON.parse(localStorage.getItem(STORE) || "[]") || []).forEach(function (k) { if (HV[k]) have[k] = 1; }); } catch (_) {}
    function picked() { var o = {}; Object.keys(wal).forEach(function (k) { if (HV[k]) o[k] = 1; }); Object.keys(have).forEach(function (k) { o[k] = 1; }); return o; }
    function haveCount() { return Object.keys(picked()).length; }
    function accessFor(l) { var p = picked(), out = []; if (l.cat === "soon") return out;
      Object.keys(p).forEach(function (k) { HV[k].opens.forEach(function (o) { if (o[0] === l.id) out.push({ by: HV[k].label, how: o[1] }); }); }); return out; }
    function openSet() { var m = {}; L.forEach(function (l) { if (accessFor(l).length) m[l.id] = 1; }); return m; }
    function mineList() { var m = openSet(); return L.filter(function (l) { return m[l.id]; }); }
    function saveHave() { try { localStorage.setItem(STORE, JSON.stringify(Object.keys(have))); } catch (_) {} }
    function col(l) { return CATS[l.cat].c; }

    var root = host.attachShadow({ mode: "open" });
    root.innerHTML = '<style>' + CSS + '</style>' +
      '<div class="root"><div class="lay">' +
        '<aside class="side" aria-label="Lounges"><div class="sbar"><b>HNL lounges</b><button type="button" class="icb" data-a="hideside" aria-label="Hide this panel" title="Hide this panel"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 6l-6 6 6 6M19 6l-6 6 6 6"/></svg></button></div>' +
          '<div class="sscroll"><section class="how"><button type="button" class="howh" data-a="howtog" aria-expanded="false"><span class="ico">' + ic("card") + '</span><span class="tx"><b>How do you get in?</b><small class="hsum">Pick your cards and status</small></span><span class="chev"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></span></button><div class="howb"></div></section>' +
          '<div class="lhd"><b class="scnt"></b><span class="ssort"></span></div><div class="slist"></div></div>' +
          '<div class="detail" hidden></div></aside>' +
        '<div class="mapcol"><div class="w" role="region" aria-label="HNL Lounge Map">' +
          '<div class="map" tabindex="0" aria-label="Airport map. Drag to move, use plus and minus to zoom.">' +
            '<div class="layer">' + drawing() + '</div><div class="pins"></div><div class="quick"></div>' +
            '<div class="legend" role="toolbar" aria-label="Show"></div><button type="button" class="mapside" data-a="showside">' + LIST_IC + 'Lounges and how to get in</button>' +
            '<div class="minebar" hidden><span class="mtxt"></span><button type="button" data-a="pick">Edit</button><button type="button" data-a="clearhave">Clear</button></div>' +
            '<div class="ctl">' +
              '<button type="button" class="btn" data-a="in" aria-label="Zoom in"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button>' +
              '<button type="button" class="btn" data-a="out" aria-label="Zoom out"><svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg></button>' +
              '<button type="button" class="btn" data-a="fit" aria-label="Back to the main view"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg></button>' +
              (D3 ? '<button type="button" class="btn turn" data-a="turnl" aria-label="Turn left"><svg viewBox="0 0 24 24"><path d="M4 9h10a6 6 0 0 1 0 12h-3M8 5 4 9l4 4"/></svg></button><button type="button" class="btn turn" data-a="turnr" aria-label="Turn right"><svg viewBox="0 0 24 24"><path d="M20 9H10a6 6 0 0 0 0 12h3M16 5l4 4-4 4"/></svg></button>' : '') +
              '<button type="button" class="btn fullbtn" data-a="full" aria-label="Full screen">' + FULL_IC + '</button>' +
            '</div>' +
            '<div class="hint" aria-hidden="true"></div>' +
            (D3 ? '<button type="button" class="see3" data-a="go3">See it in 3D</button>' +
              '<div class="bar3"><div class="seg3"><button type="button" data-a="go2" aria-pressed="false">Flat map</button><button type="button" aria-pressed="true">3D</button></div>' +
              '<div class="seg3 t3"><button type="button" data-t="day" aria-pressed="true">Day</button><button type="button" data-t="sunset" aria-pressed="false">Sunset</button><button type="button" data-t="night" aria-pressed="false">Night</button></div>' +
              '<select class="gate3" aria-label="Find my gate"><option value="">Find my gate</option></select><button type="button" class="tour3" data-a="tour3">Lounge tour</button><p class="near3" hidden></p></div>' +
              '<div class="lock3" role="dialog" aria-label="3D airport" hidden><button type="button" class="x" data-a="unlock3" aria-label="Close">×</button><h3>The 3D airport is for Pro members</h3><p>You still have the flat map with every gate and every lounge. Pro adds the 3D view, sunset and night, and the lounge tour.</p><a href="/#page=pro" target="_top">See what Pro includes</a></div>' : '') +
            '<button type="button" class="explore" data-a="full">' + FULL_IC.replace("<svg", '<svg aria-hidden="true"') + 'Tap to explore the map</button>' +
            '<div class="card" role="dialog" aria-live="polite"></div><div class="list" aria-label="All lounges"></div><div class="pick" aria-label="What gets you in"></div>' +
          '</div>' +
          '<nav class="tabs" aria-label="Quick find"></nav>' +
          '<div class="foot"><span>HNL level 2, traced from OpenStreetMap (© OpenStreetMap contributors). Lounge spots are approximate.</span><button type="button" data-a="list">' + LIST_IC + 'All lounges</button></div>' +
        '</div></div></div>' +
        '<section class="guides-sec"><h2>Which lounge <span>can I get into?</span></h2><div class="guides"></div></section>' +
      '</div>';

    var $ = function (s) { return root.querySelector(s); };
    $(".lay").appendChild($(".side"));
    var map = $(".map"), layer = $(".layer"), pinsEl = $(".pins"), card = $(".card"), list = $(".list"), pick = $(".pick"), hint = $(".hint"), quick = $(".quick"), side = $(".slist"), bar = $(".minebar");
    layer.style.width = W + "px"; layer.style.height = H + "px";
    var view = { s: 1, x: 0, y: 0 }, fitS = 1, filter = "all", selected = null, hovered = null, anim = null, full = false;

    /* theme follows the dashboard's dark mode switch */
    function theme() { host.classList.toggle("dark", document.documentElement.getAttribute("data-theme") === "dark"); }
    theme(); new MutationObserver(theme).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    /* legend: shows what each pin color means and filters by it */
    var chips = $(".legend");
    [["all", "All", ""]].concat(ORDER.map(function (k) { return [k, CATS[k].label, CATS[k].c]; })).forEach(function (c) {
      var n = c[0] === "all" ? L.length : L.filter(function (l) { return l.cat === c[0]; }).length; if (!n) return;
      var b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.dataset.f = c[0]; b.setAttribute("aria-pressed", c[0] === "all");
      b.style.setProperty("--c", c[2]); b.innerHTML = (c[0] === "all" ? "" : "<i></i>") + esc(c[1]) + " <em>" + n + "</em>";
      b.onclick = function () { setFilter(c[0]); }; chips.appendChild(b);
    });
    /* quick buttons and phone tabs */
    var QUICK = [
      ["mine", "My cards", "var(--ok)", "card", null],
      ["pp", "Priority Pass", "var(--c-pp)", "pp", function (l) { return l.cat === "pp"; }],
      ["t1", "Terminal 1", "var(--c-air)", "one", function (l) { return l.t === "t1"; }],
      ["t2", "Terminal 2", "var(--c-air)", "two", function (l) { return l.t === "t2"; }]
    ];
    var tabs = $(".tabs");
    QUICK.forEach(function (q) {
      var act = function () { if (q[0] === "mine") openPick(); else highlight(L.filter(q[4])); };
      var b = document.createElement("button"); b.type = "button"; b.className = "q"; b.dataset.q = q[0]; b.style.setProperty("--c", q[2]);
      b.innerHTML = "<span>" + ic(q[3]) + "</span>" + q[1]; b.onclick = act; quick.appendChild(b);
      if (q[0] === "t2") return;
      var t = document.createElement("button"); t.type = "button"; t.className = "tab"; t.style.setProperty("--c", q[2]);
      t.innerHTML = "<span>" + ic(q[3]) + "</span>" + q[1]; t.onclick = function () { goFull(act); }; tabs.appendChild(t);
    });
    (function () { var t = document.createElement("button"); t.type = "button"; t.className = "tab"; t.style.setProperty("--c", "var(--coral)");
      t.innerHTML = '<span>' + LIST_IC.replace("<svg", '<svg class="ln"') + '</span>All lounges'; t.onclick = function () { goFull(openList); }; tabs.appendChild(t); })();

    function isPhone() { return host.classList.contains("ph") && window.innerWidth < 700; }
    function goFull(then) { if (isPhone() && !full) { setFull(true); setTimeout(then, 60); } else then(); }

    /* pins */
    L.forEach(function (l) {
      var b = document.createElement("button"); b.type = "button";
      b.className = "pin" + (l.cat === "soon" ? " soon" : ""); b.style.setProperty("--c", col(l)); b.setAttribute("aria-label", l.name);
      b.innerHTML = '<span class="dot">' + ic(CATS[l.cat].icon) + '<span class="ck">' + CHECK + '</span></span><span class="lab">' + esc(l.short || l.name) + '</span>';
      b.addEventListener("click", function (e) { e.stopPropagation(); goFull(function () { select(l, true); }); });
      pinsEl.appendChild(b); l.el = b;
    });

    /* ---------- view math (from the Fall Fest map) ---------- */
    function size() { return { w: map.clientWidth, h: map.clientHeight }; }
    function clampView(v) { var z = size(), sw = W * v.s, sh = H * v.s;
      v.x = sw < z.w ? (z.w - sw) / 2 : Math.min(0, Math.max(z.w - sw, v.x));
      v.y = sh < z.h ? (z.h - sh) / 2 : Math.min(0, Math.max(z.h - sh, v.y)); return v; }
    function apply() { if (!map.clientWidth || is3) return; clampView(view); layer.style.transform = "translate(" + view.x + "px," + view.y + "px) scale(" + view.s + ")"; placePins(); }
    function fitView() { var z = size(); fitS = Math.min(z.w / W, z.h / H) || 1; return { s: fitS, x: (z.w - W * fitS) / 2, y: (z.h - H * fitS) / 2 }; }
    function homeView() { var z = size(); fitView(); if (z.w < 640 && !full) return fitView(); if (z.w < 640) return viewFor(L.filter(function (l) { return l.t === "t2"; }), fitS * 3); return viewFor(L, fitS * 1.4); }
    function insets() { var m = size().w < 640; return { t: m ? 62 : 70, r: m ? 58 : 70, b: m ? 26 : 30, l: m ? 22 : 30, lab: m ? 110 : 160 }; }
    function viewFor(pts, maxS) {
      var z = size(), I = insets(), x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      pts.forEach(function (p) { x0 = Math.min(x0, p.px); y0 = Math.min(y0, p.py); x1 = Math.max(x1, p.px); y1 = Math.max(y1, p.py); });
      var aw = z.w - I.l - I.r - I.lab, ah = z.h - I.t - I.b;
      var s = Math.min(aw / Math.max(1, x1 - x0), ah / Math.max(1, y1 - y0), maxS || fitS * 3);
      s = Math.max(s, fitS, Math.max(z.w / W, z.h / H));
      return { pts: pts, s: s, x: I.l + (aw - (x1 - x0) * s) / 2 - x0 * s, y: I.t + (ah - (y1 - y0) * s) / 2 - y0 * s };
    }
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    function animateTo(t, ms) {
      if (is3) { if (t.l) g3.look(t.l); else if (t.pts && t.pts.length && t.pts.length < L.length) g3.focus(t.pts); else g3.home(1300); return; }
      cancelAnimationFrame(anim); clampView(t);
      if (reduce || !ms) { view = t; apply(); return; }
      var f = { s: view.s, x: view.x, y: view.y }, t0 = performance.now();
      (function step(now) { var k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3);
        view = { s: f.s + (t.s - f.s) * e, x: f.x + (t.x - f.x) * e, y: f.y + (t.y - f.y) * e }; apply();
        if (k < 1) anim = requestAnimationFrame(step); })(t0);
    }
    function zoomAt(f, cx, cy) { var s = Math.max(fitS * .9, Math.min(fitS * 6, view.s * f)); view = { s: s, x: cx - (cx - view.x) * (s / view.s), y: cy - (cy - view.y) * (s / view.s) }; apply(); }

    /* ---------- pins: labels that never overlap ---------- */
    var dh = 0;
    function dotHalf() { if (!dh) { dh = (L[0].el.querySelector(".dot").offsetWidth / 2) || 15; } return dh; }
    function labelWidth(l) { if (!l.lw) { var had = l.el.classList.contains("nolab"); l.el.classList.remove("nolab"); l.lw = Math.max(40, l.el.querySelector(".lab").offsetWidth - 13); if (had) l.el.classList.add("nolab"); } return l.lw; }
    function uiRects() { var mr = map.getBoundingClientRect(), out = [];
      [quick, $(".ctl"), bar, $(".legend"), $(".mapside")].concat(D3 ? [$(".see3"), $(".bar3")] : []).forEach(function (el) { var r = el.getBoundingClientRect(); if (!r.width) return; out.push({ x0: r.left - mr.left - 4, y0: r.top - mr.top - 4, x1: r.right - mr.left + 4, y1: r.bottom - mr.top + 4 }); });
      return out; }
    var uiC = null, uiT = 0;
    function pos(l) { return is3 ? g3.pos(l) : [view.x + l.px * view.s, view.y + l.py * view.s]; }
    function placePins() {
      if (!L.length) return;
      var tnow = performance.now(); if (!is3 || !uiC || tnow - uiT > 250) { uiC = uiRects(); uiT = tnow; }
      var placed = uiC.slice(), zw = size().w, z = is3 ? 3 : view.s / fitS, hd = dotHalf(), mine = haveCount() ? openSet() : null;
      L.forEach(function (q) { var qp = pos(q), qx = qp[0], qy = qp[1]; placed.push({ x0: qx - hd, y0: qy - hd, x1: qx + hd, y1: qy + hd, own: q }); });
      L.slice().sort(function (a, b) { return (b === selected) - (a === selected) || (b === hovered) - (a === hovered) || (mine ? (!!mine[b.id]) - (!!mine[a.id]) : 0) || a.p - b.p; }).forEach(function (l) {
        var sp = pos(l), sx = sp[0], sy = sp[1], el = l.el, ok = !!(mine && mine[l.id]);
        var vis = l === selected || ((filter === "all" || l.cat === filter) && (!mine || ok));
        el.classList.toggle("dim", !vis); el.classList.toggle("ok", ok); el.classList.toggle("hov", l === hovered && l !== selected);
        var want = (isPhone() && !full) ? false : l === selected || l === hovered || ok || (vis && (l.p <= 1 || (l.p === 2 && z >= 1.6) || (l.p === 3 && z >= 2.3) || filter !== "all"));
        var left = false;
        if (want) {
          var lw = labelWidth(l);
          var hits = function (r) { return r.x0 < 0 || r.x1 > zw || placed.some(function (q) { return q.own !== l && r.x0 < q.x1 && r.x1 > q.x0 && r.y0 < q.y1 && r.y1 > q.y0; }); };
          var right = { x0: sx + hd - 2, y0: sy - 14, x1: sx + hd + lw, y1: sy + 14 }, lft = { x0: sx - hd - lw, y0: sy - 14, x1: sx - hd + 2, y1: sy + 14 };
          if (!hits(right)) placed.push(right);
          else if (!hits(lft)) { placed.push(lft); left = true; }
          else if (l === selected || l === hovered) { left = right.x1 > zw; placed.push(left ? lft : right); }
          else want = false;
        }
        el.classList.toggle("nolab", !want); el.classList.toggle("left", left);
        el.style.zIndex = l === selected ? 4 : l === hovered ? 3 : want ? 2 : 1;
        el.style.transform = "translate(" + (sx - hd - (left ? labelWidth(l) : 0)) + "px," + (sy - hd) + "px)";
      });
      return placed;
    }

    /* ---------- selection, filters, highlight ---------- */
    var PIN_IC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>';
    var INFO_IC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15h-2v-6h2zm0-8h-2V7h2z"/></svg>';
    var dpanel = $(".detail"), sscroll = $(".sscroll");
    function useSide() { return false; } /* details open on the map now that the list is under it */
    /* Every way in for one lounge, grouped by how it works, from the same rules as "How do you get in?" */
    function waysFor(l) {
      var by = {}, order = [], p = picked();
      HAVE.forEach(function (g) { g.items.forEach(function (i) { i.opens.forEach(function (o) {
        if (o[0] !== l.id) return; if (!by[o[1]]) { by[o[1]] = { how: o[1], who: [], mine: false }; order.push(o[1]); }
        by[o[1]].who.push(i.label); if (p[i.id]) by[o[1]].mine = true; }); }); });
      return order.map(function (k) { return by[k]; });
    }
    function detailHtml(l) {
      var acc = accessFor(l), ways = waysFor(l), soon = l.cat === "soon";
      var h = '<div class="dv" style="--c:' + col(l) + '"><span class="cat"><i></i>' + esc(CATS[l.cat].label) + '</span><h3>' + esc(l.name) + '</h3>' +
        '<div class="where">' + PIN_IC + '<span>' + esc(l.gate.replace(/^T1/, "Terminal 1").replace(/^T2/, "Terminal 2")) + '</span></div>' +
        '<div class="meta">' + esc(l.op) + (l.r == null ? '' : ' · <b>★ ' + l.r.toFixed(1) + '</b>') + '</div>' +
        '<div class="gin"><h4>' + (soon ? 'When it opens' : 'How to get in') + '</h4>';
      if (acc.length) h += '<div class="you"><b>You can get in</b> with ' + acc.map(function (a) { return esc(a.by); }).join(" or ") + '.</div>';
      else if (haveCount() && !soon) h += '<div class="you no">Nothing you picked gets you in here.</div>';
      if (ways.length) h += '<ul class="ways">' + ways.map(function (w) {
        var whoTxt = w.who.join(", "), same = w.who.length === 1 && (w.how.indexOf(w.who[0]) > -1 || w.who[0].indexOf("I would") === 0 || w.who[0].indexOf("Staying") === 0);
        return '<li class="' + (w.mine ? 'mine' : '') + '"><span class="k">' + CHECK + '</span><span><b>' + esc(w.how) + '</b>' + (same ? '' : '<small>' + esc(whoTxt) + '</small>') + '</span></li>'; }).join("") + '</ul>';
      var extra = l.access.filter(function (a) { return !ways.some(function (w) { return w.how.toLowerCase().indexOf(a.toLowerCase()) > -1; }); });
      if (extra.length && (l.cat === "resort" || soon || !ways.length)) h += (ways.length ? '<div class="pg" style="margin:4px 14px 0">' + (l.cat === "resort" ? 'Which stays count' : 'Also accepted') + '</div>' : '') + '<ul class="ways">' + extra.map(function (a) { return '<li><span class="k">' + CHECK + '</span><span><b>' + esc(a) + '</b></span></li>'; }).join("") + '</ul>';
      if (l.note) h += '<div class="must">' + INFO_IC + '<span>' + esc(l.note) + '</span></div>';
      h += '</div>';
      if (l.blurb) h += '<h5>What it is like</h5><p>' + esc(l.blurb) + '</p>';
      if (l.url) h += '<a class="a" href="' + esc(SITE + l.url) + '" target="_top">Read the full review ' + ic("ext") + '</a>';
      return h + '</div>';
    }
    var under = document.createElement("section"); under.className = "under"; under.hidden = true; under.setAttribute("aria-label", "Lounge details"); $(".lay").insertBefore(under, $(".side"));
    function openCard(on) { card.classList.toggle("open", on); card.scrollTop = 0; uiC = null; placePins(); }
    function select(l, fly) {
      selected = l; if (g3) g3.sel(l); if (!l || !touring) stopTour();
      L.forEach(function (q) { q.el.classList.remove("sel"); });
      syncRows();
      if (!l) { card.classList.remove("on", "open"); under.hidden = true; host.classList.remove("picked"); dpanel.hidden = true; sscroll.hidden = false; placePins(); return; }
      l.el.classList.add("sel");
      if (useSide()) {
        card.classList.remove("on");
        dpanel.innerHTML = '<button type="button" class="back" data-a="back"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>All lounges</button>' + detailHtml(l);
        sscroll.hidden = true; dpanel.hidden = false; dpanel.scrollTop = 0;
      } else {
        var ph1 = isPhone(), place1 = (ph1 ? l.gate : l.gate.replace(/^T1/, "Terminal 1").replace(/^T2/, "Terminal 2")) + (l.r == null ? "" : " · ★ " + l.r.toFixed(1));
        card.innerHTML = '<div class="mini" style="--c:' + col(l) + '"><span class="pic">' + ic(CATS[l.cat].icon) + '</span><span class="t"><b>' + esc(ph1 ? l.short || l.name : l.name) + '</b><small>' + esc(place1) + '</small></span><button type="button" class="more" aria-label="Details for ' + esc(l.name) + '">Details</button><button type="button" class="x" aria-label="Close">×</button></div>' +
          '<span class="grab" aria-hidden="true"></span><button type="button" class="x" aria-label="Make the details smaller">×</button>' + detailHtml(l);
        card.classList.remove("open"); card.classList.add("on"); card.scrollTop = 0; host.classList.add("picked");
        card.querySelector(".mini .x").onclick = function () { select(null); };
        card.lastElementChild.previousElementSibling.onclick = function () { openCard(false); };
        card.querySelector(".more").onclick = function () { stopTour(); if (full || isPhone()) openCard(true); else under.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" }); };
        under.innerHTML = '<button type="button" class="x" aria-label="Close details">×</button>' + detailHtml(l); under.hidden = false;
        under.querySelector(".x").onclick = function () { select(null); };
      }
      if (fly) { var z = size(), s2 = Math.max(view.s, fitS * 2.2), cx = z.w / 2;
        animateTo({ l: l, s: s2, x: cx - l.px * s2, y: z.h * .47 - l.py * s2 }, 450);
      } else placePins();
    }
    function setFilter(f) {
      filter = f; clearTimeout(pulseT);
      L.forEach(function (l) { l.el.classList.remove("pulse"); });
      root.querySelectorAll(".chip").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.f === f); });
      if (f !== "all") animateTo(viewFor(L.filter(function (l) { return l.cat === f; })), 450);
      if (selected && f !== "all" && selected.cat !== f) select(null);
      syncRows(); placePins();
    }
    var pulseT;
    function highlight(arr, keep) {
      clearTimeout(pulseT); select(null);
      L.forEach(function (l) { l.el.classList.remove("pulse"); });
      arr.forEach(function (l) { l.el.classList.add("pulse"); });
      if (arr.length === 1) select(arr[0], true); else if (arr.length) animateTo(viewFor(arr), 450);
      if (keep) return;
      pulseT = setTimeout(function () { arr.forEach(function (l) { l.el.classList.remove("pulse"); }); }, 4500);
    }

    /* ---------- how do you get in: inline in the side panel, full screen sheet on phones ---------- */
    var SHORTL = { "amex-business-platinum": "Amex Biz Platinum", "chase-sapphire-reserve": "Sapphire Reserve", "chase-sapphire-reserve-business": "Sapphire Reserve Biz", "capone-venture-x": "Venture X",
      "ppm": "Priority Pass membership", "ow": "Oneworld Sapphire or Emerald", "atmos": "Atmos elite", "pualani": "Pualani Platinum or Gold",
      "day": "Day pass", "ko": "Ko Olina resort guest", "lanai": "Lānaʻi resort guest" };
    var GNAME = { "Cards": "Cards", "Memberships and status": "Memberships and status", "Flying business or first today on": "Flying business or first today", "Other ways in": "Other ways in" };
    function pickChips() {
      var p = picked();
      return HAVE.map(function (g) {
        return '<div class="pg">' + esc(GNAME[g.g] || g.g) + '</div><div class="pc">' + g.items.map(function (i) {
          return '<button type="button" data-have="' + i.id + '" aria-pressed="' + !!p[i.id] + '"><i>' + CHECK + '</i>' + esc(SHORTL[i.id] || i.label) + (wal[i.id] ? ' <small>WALLET</small>' : '') + '</button>'; }).join("") + '</div>';
      }).join("");
    }
    function summary() { var n = haveCount(), m = mineList().length;
      return n ? m + (m === 1 ? " lounge" : " lounges") + " open to you · " + n + " picked" : "Pick your cards and status"; }
    function renderHow() {
      $(".howb").innerHTML = pickChips() + '<div class="howf"><p class="fine">Card rules checked Oct 17, 2026. Status usually needs a same-day flight on that airline or alliance.</p>' +
        (haveCount() ? '<button type="button" class="lnk" data-a="clearhave">Clear all</button>' : '') + '</div>';
      $(".hsum").textContent = summary(); $(".how").classList.toggle("on", !!haveCount());
    }
    var howOpen = false; try { howOpen = localStorage.getItem("hrtLoungeHowOpen") === "1"; } catch (_) {}
    function setHow(o) { howOpen = o; $(".how").classList.toggle("open", o); $(".howh").setAttribute("aria-expanded", o); try { localStorage.setItem("hrtLoungeHowOpen", o ? "1" : "0"); } catch (_) {} }
    function renderPick() {
      var n = mineList().length;
      pick.innerHTML = '<button type="button" class="close" data-a="closepick">Back to map</button><h4>How do you get in?</h4>' +
        '<p class="lead">Tap everything you have. The lounges you can use light up.' + (Object.keys(wal).length ? ' Cards from My Wallet are already picked.' : '') + '</p>' + pickChips() +
        '<p class="fine">Card rules checked Oct 17, 2026. Status usually needs a same-day flight on that airline or alliance.</p>' +
        '<div class="res"><b>' + (haveCount() ? n + (n === 1 ? ' lounge is' : ' lounges are') + ' open to you' : 'Nothing picked yet') + '</b><span>' +
        (haveCount() ? '<button type="button" class="clr" data-a="clearhave">Clear</button>' : '') + '<button type="button" class="go" data-a="closepick">Show on map</button></span></div>';
    }
    function openPick() {
      if (useSide()) { select(null); setHow(true); sscroll.scrollTop = 0; return; }
      select(null); closeList(); renderPick(); pick.classList.add("on"); var b = pick.querySelector(".close"); if (b) b.focus({ preventScroll: true }); map.scrollTop = 0; }
    function closePick() { pick.classList.remove("on"); if (haveCount()) { var m = mineList(); select(null); if (m.length) animateTo(viewFor(m), 450); } }
    function toggleHave(k) { if (wal[k]) delete wal[k]; else if (have[k]) delete have[k]; else have[k] = 1; saveHave(); }
    pick.addEventListener("click", function (e) { var b = e.target.closest("[data-have]"); if (!b) return;
      toggleHave(b.dataset.have); var st = pick.scrollTop; renderPick(); pick.scrollTop = st; updateMine(); });
    $(".howb").addEventListener("click", function (e) { var b = e.target.closest("[data-have]"); if (!b) return;
      toggleHave(b.dataset.have); updateMine(); var m = mineList(); if (m.length) animateTo(viewFor(m), 450); });
    function updateMine() {
      var n = haveCount(), m = mineList();
      bar.hidden = !n;
      $(".mtxt").textContent = m.length + (m.length === 1 ? " lounge open to you" : " lounges open to you");
      quick.querySelector('[data-q="mine"]').classList.toggle("on", !!n);
      renderHow();
      if (selected) select(selected, false);
      renderSide(); placePins();
    }

    /* ---------- lists: side list (desktop) and the slide-up list ---------- */
    function sorted() { var m = haveCount() ? openSet() : null;
      return L.slice().sort(function (a, b) { return (m ? (!!m[b.id]) - (!!m[a.id]) : 0) || ORDER.indexOf(a.cat) - ORDER.indexOf(b.cat) || (b.r || 0) - (a.r || 0); }); }
    function rowHtml(l) {
      var acc = accessFor(l);
      return '<button type="button" class="row' + (l.cat === "soon" ? ' soon' : '') + '" data-id="' + l.id + '" style="--c:' + col(l) + '"><span class="dt">' + ic(CATS[l.cat].icon) + (acc.length ? '<span class="ck">' + CHECK + '</span>' : '') + '</span>' +
        '<span class="nm"><b>' + esc(l.name) + '</b><small>' + esc(l.gate) + '</small>' + (acc.length ? '<span class="ac">✓ Open to you with ' + esc(acc[0].by) + '</span>' : '') + '</span>' +
        '<span class="rt' + (l.r === topR ? ' top' : '') + '">' + (l.r == null ? (l.cat === "soon" ? 'Soon' : '') : '★ ' + l.r.toFixed(1)) + '</span></button>';
    }
    function renderSide() {
      var m = haveCount() ? openSet() : null, s = sorted();
      if (m) { var a = s.filter(function (l) { return m[l.id]; }), b = s.filter(function (l) { return !m[l.id]; });
        side.innerHTML = (a.length ? '<div class="grp">Open to you</div>' + a.map(rowHtml).join("") : '') + '<div class="grp">Other lounges</div>' + b.map(rowHtml).join(""); }
      else side.innerHTML = s.map(rowHtml).join("");
      $(".ssort").textContent = m ? "" : "Tap a lounge for how to get in"; syncRows(); }
    function syncRows() {
      var n = 0, m = haveCount() ? openSet() : null;
      root.querySelectorAll(".row").forEach(function (r) { var l = byId[r.dataset.id], vis = filter === "all" || l.cat === filter;
        if (side.contains(r)) { r.classList.toggle("off", !vis); if (vis) n++; }
        r.classList.toggle("no", !!m && !m[l.id]); r.classList.toggle("sel", l === selected); r.classList.toggle("hov", l === hovered); });
      $(".scnt").textContent = n + (n === 1 ? " lounge" : " lounges") + (filter === "all" ? "" : " · " + CATS[filter].label);
    }
    side.addEventListener("click", function (e) { var r = e.target.closest(".row"); if (!r) return; var l = byId[r.dataset.id]; $(".w").scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" }); select(l, true); });
    side.addEventListener("mouseover", function (e) { var r = e.target.closest(".row"), l = r ? byId[r.dataset.id] : null; if (l !== hovered) { hovered = l; syncRows(); placePins(); } });
    side.addEventListener("mouseleave", function () { hovered = null; syncRows(); placePins(); });
    function renderList() {
      var h = '<button type="button" class="close" data-a="closelist">Back to map</button><h4>All lounges</h4>', m = haveCount() ? openSet() : null;
      if (m) { var mine = sorted().filter(function (l) { return m[l.id]; }); if (mine.length) h += '<div class="grp">Open to you</div>' + mine.map(rowHtml).join(""); }
      ORDER.forEach(function (k) { var items = sorted().filter(function (l) { return l.cat === k && !(m && m[l.id]); }); if (!items.length) return;
        h += '<div class="grp">' + esc(CATS[k].label) + '</div>' + items.map(rowHtml).join(""); });
      list.innerHTML = h;
      list.querySelectorAll(".row").forEach(function (b) { b.onclick = function () { closeList(); setFilter("all"); select(byId[b.dataset.id], true); }; });
      syncRows();
    }
    function openList() { select(null); pick.classList.remove("on"); renderList(); list.classList.add("on"); list.querySelector(".close").focus({ preventScroll: true }); map.scrollTop = 0; }
    function closeList() { list.classList.remove("on"); }
    /* ---------- full screen (moves the map to the top of the page, works on iPhone too) ---------- */
    var placeholder = null;
    /* Inside the dashboard's frame on a phone, "full screen" is the frame, which is taller than the screen.
       Size the map to what shows between the dashboard's top bar and bottom tabs, and scroll it into view. */
    function fitFrame(on) { var w = $(".w"); w.style.height = "";
      if (!on) return; try { var f = window.frameElement; if (!f) return; var pw = window.parent, ph = isPhone(), z = f.getBoundingClientRect().width / f.offsetWidth || 1, top = ph ? 72 : 8, h = (pw.innerHeight - top - (ph ? 68 : 8)) / z; if (f.clientHeight < h + 40) return;
        w.style.height = Math.max(420, h) + "px"; pw.scrollTo({ top: Math.max(0, f.getBoundingClientRect().top + pw.pageYOffset - top), behavior: "auto" }); } catch (_) {} }
    function setFull(on) {
      if (on === full) return; if (!on && is3 && isPhone()) go2(true); full = on;
      var b = $(".fullbtn");
      if (on) {
        placeholder = document.createElement("div"); placeholder.style.height = host.offsetHeight + "px";
        host.parentNode.insertBefore(placeholder, host); document.body.appendChild(host);
        host.classList.add("full"); document.documentElement.style.overflow = "hidden";
        fitFrame(true); b.setAttribute("aria-label", "Exit full screen"); b.innerHTML = X_IC;
      } else {
        host.classList.remove("full"); fitFrame(false); placeholder.parentNode.insertBefore(host, placeholder); placeholder.remove(); placeholder = null;
        document.documentElement.style.overflow = "";
        b.setAttribute("aria-label", "Full screen"); b.innerHTML = FULL_IC;
      }
      requestAnimationFrame(function () { resetMeasures(); fitView(); if (!selected) view = homeView(); apply(); if (selected) select(selected, true); });
    }
    (function () { var y0 = null;
      card.addEventListener("touchstart", function (e) { if (card.scrollTop > 0) return; y0 = e.touches[0].clientY; }, { passive: true });
      card.addEventListener("touchmove", function (e) { if (y0 == null) return; var dy = e.touches[0].clientY - y0; if (dy > 0) card.style.transform = "translateY(" + dy + "px)"; }, { passive: true });
      card.addEventListener("touchend", function (e) { if (y0 == null) return; var dy = e.changedTouches[0].clientY - y0; card.style.transform = ""; y0 = null; var op = card.classList.contains("open"); if (dy > 70) { if (op) openCard(false); else select(null); } else if (dy < -30 && !op && full) openCard(true); });
    })();
    map.addEventListener("touchmove", function (e) { if (full && !e.target.closest(".card,.list,.pick")) e.preventDefault(); }, { passive: false });

    /* ---------- gestures ---------- */
    var pts = new Map(), drag = null, pinch = null, hintT, UI = ".pin,.ctl,.quick,.card,.list,.pick,.explore,.minebar,.legend,.mapside,.see3,.bar3,.lock3";
    function showHint(t) { hint.textContent = t; hint.classList.add("on"); clearTimeout(hintT); hintT = setTimeout(function () { hint.classList.remove("on"); }, 1400); }
    map.addEventListener("pointerdown", function (e) {
      if (is3 || busy3 || e.target.closest(UI)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) { var a = Array.from(pts.values()); drag = null;
        pinch = { d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), s: view.s, vx: view.x, vy: view.y, mx: (a[0].x + a[1].x) / 2, my: (a[0].y + a[1].y) / 2 };
        try { map.setPointerCapture(e.pointerId); } catch (_) {} return; }
      if (e.pointerType === "touch" && !full) { drag = { touchOnly: true, sx: e.clientX, sy: e.clientY }; return; }
      drag = { sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y, moved: false };
      try { map.setPointerCapture(e.pointerId); } catch (_) {}
    });
    map.addEventListener("pointermove", function (e) {
      if (!pts.has(e.pointerId)) return;
      if (e.pointerType === "mouse" && !e.buttons) { dropDrag(); return; } /* let go where we could not see it */
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      var r = map.getBoundingClientRect();
      if (pinch && pts.size >= 2) { var a = Array.from(pts.values()), d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
        var s = Math.max(fitS * .9, Math.min(fitS * 6, pinch.s * d / pinch.d));
        var mx = (a[0].x + a[1].x) / 2 - r.left, my = (a[0].y + a[1].y) / 2 - r.top, ox = pinch.mx - r.left, oy = pinch.my - r.top;
        cancelAnimationFrame(anim); view = { s: s, x: mx - (ox - pinch.vx) * (s / pinch.s), y: my - (oy - pinch.vy) * (s / pinch.s) }; apply(); return; }
      if (!drag) return;
      if (drag.touchOnly) { if (!isPhone() && Math.abs(e.clientX - drag.sx) > 24 && Math.abs(e.clientX - drag.sx) > Math.abs(e.clientY - drag.sy)) showHint("Use two fingers to move the map, or tap full screen"); return; }
      if (Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy) > 4) { drag.moved = true; map.classList.add("drag"); }
      cancelAnimationFrame(anim); view.x = drag.vx + e.clientX - drag.sx; view.y = drag.vy + e.clientY - drag.sy; apply();
    });
    function up(e) {
      pts.delete(e.pointerId); if (pts.size < 2) pinch = null; map.classList.remove("drag");
      if (drag && !drag.moved && !drag.touchOnly && !e.target.closest(UI)) select(null);
      if (drag && drag.touchOnly && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 10 && !e.target.closest(UI)) { if (isPhone()) setFull(true); else select(null); }
      drag = null;
    }
    /* double-click or double-tap an open spot to zoom in there, flat or 3D */
    var tapT = 0, tapX = 0, tapY = 0, dnX = 0, dnY = 0;
    map.addEventListener("pointerdown", function (e) { dnX = e.clientX; dnY = e.clientY; }, true);
    map.addEventListener("click", function (e) {
      if (busy3 || e.target.closest(UI) || Math.hypot(e.clientX - dnX, e.clientY - dnY) > 8) { tapT = 0; return; }
      var t = e.timeStamp; if (t - tapT > 400 || Math.hypot(e.clientX - tapX, e.clientY - tapY) > 30) { tapT = t; tapX = e.clientX; tapY = e.clientY; return; }
      tapT = 0; stopTour(); var ok;
      if (is3) ok = g3.zoomTo(e.clientX, e.clientY, .5);
      else { var r = map.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, max = fitS * 6, s = Math.min(max, view.s * 2), k = s / view.s; ok = k > 1.03; if (ok) animateTo({ s: s, x: x - (x - view.x) * k, y: y - (y - view.y) * k }, 300); }
      if (!ok) showHint("That's as close as it goes"); });
    map.addEventListener("dblclick", function (e) { if (!e.target.closest(UI)) e.preventDefault(); });
    function dropDrag() { pts.clear(); pinch = null; drag = null; map.classList.remove("drag"); }
    window.addEventListener("blur", dropDrag); map.addEventListener("dragstart", function (e) { e.preventDefault(); });
    map.addEventListener("pointerup", up); map.addEventListener("pointercancel", up);
    map.addEventListener("wheel", function (e) {
      if (e.target.closest(".card,.list,.pick")) return;
      if (!(e.ctrlKey || e.metaKey) && !full) { showHint(/Mac|iPhone|iPad/.test(navigator.platform) ? "Hold ⌘ and scroll to zoom" : "Hold Ctrl and scroll to zoom"); return; }
      e.preventDefault(); if (is3) { g3.zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * (e.ctrlKey ? .008 : .0022)), 0); return; }
      var r = map.getBoundingClientRect(); cancelAnimationFrame(anim);
      zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .002)), e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });
    map.addEventListener("keydown", function (e) {
      if (e.target.closest(".card,.list,.pick") && e.key !== "Escape") return;
      var z = size(), k = e.key, st = 60;
      if (is3 && !e.target.closest("select")) { var hit = true; if (k === "+" || k === "=") g3.zoom(.75); else if (k === "-") g3.zoom(1.33); else if (k === "ArrowLeft") g3.turn(-.25); else if (k === "ArrowRight") g3.turn(.25); else hit = false; if (hit) { e.preventDefault(); return; } }
      if (k === "+" || k === "=") zoomAt(1.3, z.w / 2, z.h / 2);
      else if (k === "-") zoomAt(1 / 1.3, z.w / 2, z.h / 2);
      else if (k === "ArrowLeft") { view.x += st; apply(); } else if (k === "ArrowRight") { view.x -= st; apply(); }
      else if (k === "ArrowUp") { view.y += st; apply(); } else if (k === "ArrowDown") { view.y -= st; apply(); }
      else if (k === "Escape") { if (pick.classList.contains("on")) closePick(); else if (list.classList.contains("on")) closeList(); else if (selected) select(null); else if (full) setFull(false); return; }
      else return;
      e.preventDefault();
    });
    var ACTIONS = {
      go3: function () { go3(); }, go2: function () { go2(); }, tour3: function () { runTour(); }, unlock3: function () { $(".lock3").hidden = true; },
      turnl: function () { stopTour(); g3.turn(-.5); }, turnr: function () { stopTour(); g3.turn(.5); },
      in: function (z) { if (is3) { g3.zoom(.68); return; } animateTo({ s: Math.min(fitS * 6, view.s * 1.5), x: z.w / 2 - (z.w / 2 - view.x) * 1.5, y: z.h / 2 - (z.h / 2 - view.y) * 1.5 }, 250); },
      out: function (z) { if (is3) { g3.zoom(1.47); return; } var f = Math.max(fitS * .9, view.s / 1.5) / view.s; animateTo({ s: view.s * f, x: z.w / 2 - (z.w / 2 - view.x) * f, y: z.h / 2 - (z.h / 2 - view.y) * f }, 250); },
      fit: function () { select(null); setFilter("all"); animateTo(homeView(), 350); },
      full: function () { setFull(!full); },
      list: function () { openList(); },
      hideside: function () { host.classList.add("nolist"); try { localStorage.setItem("hrtLoungeListHidden", "1"); } catch (_) {} if (selected) select(selected, true); },
      showside: function () { host.classList.remove("nolist"); try { localStorage.removeItem("hrtLoungeListHidden"); } catch (_) {} if (selected) select(selected, true); },
      howtog: function () { setHow(!howOpen); },
      back: function () { select(null); },
      closelist: function () { closeList(); },
      pick: function () { goFull(openPick); },
      closepick: function () { closePick(); },
      clearhave: function () { have = {}; wal = {}; saveHave(); if (pick.classList.contains("on")) renderPick(); updateMine(); }
    };
    root.addEventListener("click", function (e) { var a = e.target.closest("[data-a]"); if (a && ACTIONS[a.dataset.a]) ACTIONS[a.dataset.a](size()); });

    /* ---------- 3D (Pro members) ---------- */
    var touring = false, hinted = false;
    function level3() { try { return D3.level() || "guest"; } catch (_) { return "guest"; } }
    function load3(src) { return new Promise(function (ok, no) { var s = document.createElement("script"); s.src = (D3.base || "assets/") + src; s.onload = ok; s.onerror = function () { s.remove(); no(new Error(src)); }; document.head.appendChild(s); }); }
    function go3() {
      if (is3 || busy3) return;
      if (level3() !== "pro") { $(".lock3").hidden = false; return; }
      var b = $(".see3"); busy3 = true; b.disabled = true; b.textContent = "Building the airport...";
      (window.THREE ? Promise.resolve() : load3("vendor/three-0.159.0.min.js")).then(function () { return window.HRT_LOUNGE_3D ? 0 : load3("lounge-3d.js"); })
        .then(function () { return new Promise(function (ok) { setTimeout(ok, 40); }); }).then(function () {
          if (!g3) { g3 = window.HRT_LOUNGE_3D.create({ map: map, osm: OSM, lounges: L, still: reduce, small: window.matchMedia && matchMedia("(pointer: coarse)").matches,
              skip: function (e) { return !!(e.target.closest && e.target.closest(".ctl,.quick,.card,.list,.pick,.explore,.minebar,.legend,.see3,.bar3,.lock3")); }, place: placePins, touched: stopTour, lost: function () { if (is3) go2(true); g3 = null; root.querySelectorAll(".gl3,.ov3").forEach(function (c) { c.remove(); }); showHint("3D stopped. Tap See it in 3D to start it again."); } });
            $(".gate3").innerHTML = '<option value="">Find my gate</option>' + "ABCDEFG".split("").map(function (k) { return '<optgroup label="Gates ' + k + '">' + g3.gates.filter(function (g) { return g[0] === k; }).sort(function (a, c) { return a.slice(1) - c.slice(1); }).map(function (g) { return "<option>" + g + "</option>"; }).join("") + "</optgroup>"; }).join("");
            if (document.documentElement.getAttribute("data-theme") === "dark") time3("night"); }
          cancelAnimationFrame(anim); g3.sel(selected);
          is3 = true; g3.enter(view); host.classList.add("is3"); if (!hinted) { hinted = true; setTimeout(function () { if (is3) showHint("Drag to turn the airport. Double-click to zoom in."); }, 2300); } map.setAttribute("aria-label", "Airport in 3D. Drag to turn it, use plus and minus to zoom.");
        }).catch(function (e) { if (window.console) console.error(e); is3 = false; g3 = null; root.querySelectorAll(".gl3,.ov3").forEach(function (c) { c.remove(); }); showHint("3D can't run in this browser. The flat map still works."); })
        .then(function () { busy3 = false; b.disabled = false; label3(); });
    }
    function go2(now) {
      if (!is3) return; stopTour(); $(".gate3").value = ""; $(".near3").hidden = true;
      var t = clampView(homeView()), end = function () { is3 = false; host.classList.remove("is3"); map.setAttribute("aria-label", "Airport map. Drag to move, use plus and minus to zoom."); view = homeView(); apply(); };
      if (selected) select(null); if (now) { g3.stop(); end(); } else g3.leave(t, end);
    }
    function label3() { var pro = level3() === "pro"; $(".see3").innerHTML = "See it in 3D" + (pro ? "" : " <i>Pro</i>"); }
    function time3(k) { g3.time(k); root.querySelectorAll("[data-t]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.t === k); }); }
    function stopTour() { if (!tour) return; clearTimeout(tour); tour = 0; $(".tour3").textContent = "Lounge tour"; }
    function runTour() {
      if (tour) { stopTour(); return; }
      var q = L.filter(function (l) { return l.r != null && l.cat !== "soon"; }).sort(function (a, b) { return b.r - a.r; }), i = 0; setFilter("all"); $(".tour3").textContent = "Stop tour";
      (function next() { if (i >= q.length) { stopTour(); select(null); return; } tour = tour || 1; touring = true; select(q[i++], true); touring = false; tour = setTimeout(next, 6500); })();
    }
    if (D3) {
      label3(); map.addEventListener("pointerenter", label3); setTimeout(label3, 3000); setTimeout(label3, 9000);
      root.querySelectorAll("[data-t]").forEach(function (b) { b.onclick = function () { time3(b.dataset.t); }; });
      $(".gate3").onchange = function () { stopTour(); if (selected) select(null); var a = g3.gate(this.value), n = $(".near3"); n.hidden = !a.length;
        if (a.length) n.innerHTML = "<b>Closest lounges to Gate " + esc(this.value) + ":</b> " + a.slice(0, 3).map(function (q) { return esc(q.l.short || q.l.name) + " (" + q.ft.toLocaleString() + " ft)"; }).join(", ") + ". Straight line, so your walk will be longer."; };
    }

    /* ---------- guide cards: Show on map ---------- */
    var guides = GUIDES.filter(function (g) { return g.ids.some(function (id) { return byId[id]; }); });
    $(".guides").innerHTML = guides.map(function (g, i) { return '<button type="button" class="g" data-g="' + i + '" style="--c:' + CATS[g.cat].c + '"><span class="ib">' + ic(CATS[g.cat].icon) + '</span><h3>' + esc(g.t) + '</h3><p>' + esc(g.p) + '</p><span class="go">' + ic("map") + 'Show on map</span></button>'; }).join("");
    $(".guides").addEventListener("click", function (e) {
      var b = e.target.closest("[data-g]"); if (!b) return; var g = guides[+b.dataset.g];
      var run = function () { setFilter("all"); highlight(g.ids.map(function (id) { return byId[id]; }).filter(Boolean)); };
      if (isPhone()) goFull(run); else { $(".w").scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" }); setTimeout(run, 350); }
    });

    /* ---------- size classes (the dashboard sidebar takes room, so go by the widget's own width) ---------- */
    var lastW = 0;
    function resetMeasures() { dh = 0; L.forEach(function (l) { l.lw = 0; }); }
    function sizeClasses() { if (full) { if (host.classList.contains("ph") && deskFrame()) setFull(false); else return; } var w = host.clientWidth; if (!w) return;
      var ph = w < 640 && !deskFrame(); host.classList.toggle("wide", w >= 900); host.classList.toggle("mid", w < 900 && !ph); host.classList.toggle("ph", ph); }
    /* a computer window can leave this frame narrow: that is still a computer, not a phone */
    function deskFrame() { try { return window.parent !== window && window.parent.innerWidth > 860; } catch (_) { return false; } }
    function init() { sizeClasses(); fitView(); view = homeView(); apply(); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { resetMeasures(); apply(); });
    if (window.ResizeObserver) {
      new ResizeObserver(function () { sizeClasses(); }).observe(host);
      new ResizeObserver(function () { var z = size(); if (!z.w) return; resetMeasures(); if (Math.abs(z.w - lastW) > 40 && !selected) { lastW = z.w; view = homeView(); } else fitView(); apply(); }).observe(map);
    } else window.addEventListener("resize", init);
    try { localStorage.removeItem("hrtLoungeListHidden"); } catch (_) {}
    setHow(howOpen); updateMine(); init();

    return {
      show: function (id) { var l = byId[id]; if (!l) return; setFilter("all");
        if (isPhone()) goFull(function () { select(l, true); }); else setTimeout(function () { select(l, true); }, 60); },
      mine: function () { setFilter("all"); var m = mineList(); if (m.length) setTimeout(function () { highlight(m); }, 60); else goFull(openPick); },
      setWallet: function (ids) { wal = {}; (ids || []).forEach(function (k) { if (HV[k]) wal[k] = 1; }); if (pick.classList.contains("on")) renderPick(); updateMine(); },
      resize: function () { sizeClasses(); resetMeasures(); fitView(); if (!selected) view = homeView(); apply(); }
    };
  }

  window.HRT_LOUNGE_MAP = { mount: mount, HAVE: HAVE };
})();
