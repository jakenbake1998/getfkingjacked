// Key poses for every exercise's 3D demo. Angles in degrees.
//   Limbs: 0 = pointing down, 90 = forward, 180 = up, -90 = back. [near side, far side]
//   Torso t: 0 = upright, 90 = leaning forward flat (head forward), -90 = lying on your back (head back).
//   abd / labd: arm / leg raised out to the side. tw: torso twist. heel: calf raise height.
//   root + at: which joint is pinned where. ground: joints that rest on the floor.
//   fit: [{ j, y }, { j, y }] pins the first joint to a surface and tips the body until the second reaches its surface.
(function () {
  const D = window.Figure.defs;
  const FL = 186; // floor
  const STAND = { t: 0, hd: 0, ua: [4, 2], fa: [2, 0], th: [4, 5], sh: [-3, -4] };
  const st = (o) => Object.assign({}, STAND, o);
  const standing = (extra) => Object.assign({ root: 'ankle', at: [100, 180], ground: ['ankle0', 'ankle1'] }, extra);
  const add = (id, def) => { if (!D[id]) D[id] = def; };
  const copy = (id, from, over) => add(id, Object.assign({}, D[from], over, { a: Object.assign({}, D[from].a, over && over.a), b: Object.assign({}, D[from].b, over && over.b) }));
  const BACKCAM = [-0.5, 0.2, 0.84], HIGHCAM = [0.35, 0.6, 0.72], FRONTCAM = [0.85, 0.15, 0.5], SIDECAM = [0.15, 0.25, 0.96];

  // ---------------- back ----------------
  const hang = (abdA, abdB, uaB) => ({ root: 'mid', at: [100, -12], pullbar: { y: -14 }, cam: [0.45, 0.05, 0.89],
    a: { t: 0, ua: [180, 180], fa: [180, 180], abd: [abdA, abdA], th: [8, 4], sh: [-30, -26] },
    b: { t: -4, ua: [uaB, uaB], fa: [172, 172], abd: [abdB, abdB], th: [14, 10], sh: [-40, -34] } });
  add('pullup', Object.assign(hang(22, 46, 20), { gripW: 37 }));
  add('neutral_pullup', Object.assign(hang(10, 22, 24), { gripW: 28 }));
  add('chinup', Object.assign(hang(6, 12, 34), { gripW: 25 }));
  add('hanging_knee_raise', Object.assign(hang(16, 16, 180), { target: { abs: 1, obliques: 2, forearms: 2 },
    b: { t: -8, ua: [180, 180], fa: [180, 180], abd: [16, 16], th: [104, 100], sh: [6, 4] } }));
  add('kneel_pulldown', { root: 'knee0', at: [100, FL - 5.5], cable: [150, 8], cableTo: 'mid', hold: 'cbar', handsZ: 26,
    a: { t: 6, ua: [158, 158], fa: [160, 160], th: [0, 0], sh: [-92, -90] },
    b: { t: -4, ua: [-12, -12], fa: [150, 150], th: [0, 0], sh: [-92, -90] } });
  add('db_row', standing({ hold: 'db1', bench: { at: 'hand1', w: 70, side: 'right' }, cam: [0.3, 0.25, 0.92],
    a: { t: 76, hd: -12, ua: [0, 2], fa: [0, 0], th: [22, 6], sh: [-6, -4] },
    b: { t: 76, hd: -12, ua: [-84, 2], fa: [8, 0], th: [22, 6], sh: [-6, -4] } })); // v3.7: full pull
  add('cs_db_row', standing({ hold: 'db', handsZ: 21, chestPad: true, cam: [0.3, 0.2, 0.93],
    a: { t: 50, hd: -8, ua: [0, 0], fa: [0, 0], th: [24, 24], sh: [-14, -14] },
    b: { t: 50, hd: -8, ua: [-80, -80], fa: [8, 8], th: [24, 24], sh: [-14, -14] } })); // v3.7: full pull
  add('bb_row', standing({ hold: 'bar', handsZ: 22, cam: [0.4, 0.15, 0.9],
    a: { t: 66, hd: -12, ua: [2, 2], fa: [0, 0], th: [20, 18], sh: [-10, -8] },
    b: { t: 66, hd: -12, ua: [-86, -86], fa: [4, 4], th: [20, 18], sh: [-10, -8] } })); // v3.7: full pull, elbows past the back
  copy('db_bo_row', 'bb_row', { hold: 'db', handsZ: 22 });
  add('seated_cable_row', { root: 'hip', at: [92, 144], box: { x0: 70, x1: 112, top: 156 }, cable: [196, 160], cableTo: 'mid', hold: 'handle', handsZ: 5,
    a: { t: 22, hd: -6, ua: [82, 82], fa: [86, 86], th: [80, 80], sh: [60, 60] },
    b: { t: -6, hd: 0, ua: [-24, -24], fa: [84, 84], th: [80, 80], sh: [60, 60] } }); // v3.4: handle finishes at the belly, not inside it
  add('sa_cable_row', standing({ cable: [196, 92], hold: 'handle', handsZ: null,
    a: { t: 14, tw: 18, ua: [84, 4], fa: [88, 2], th: [10, -14], sh: [-6, 6] },
    b: { t: 10, tw: -16, ua: [-36, 4], fa: [78, 2], th: [10, -14], sh: [-6, 6] } }));
  add('kb_gorilla_row', standing({ hold: 'kb', cam: [0.45, 0.25, 0.86],
    a: { t: 80, hd: -14, ua: [-84, 6], fa: [8, 4], th: [32, 32], sh: [-16, -16], labd: [10, 14] },
    b: { t: 80, hd: -14, ua: [6, -84], fa: [4, 8], th: [32, 32], sh: [-16, -16], labd: [14, 10] } })); // v3.7: full pull (elbow past the back, bell at the hip) and a full hang
  add('straight_arm_pd', standing({ cable: [176, 14], cableTo: 'mid', hold: 'cbar', handsZ: 20,
    a: { t: 24, hd: -6, ua: [146, 146], fa: [148, 148], th: [10, 8], sh: [-6, -4] },
    b: { t: 24, hd: -6, ua: [4, 4], fa: [6, 6], th: [10, 8], sh: [-6, -4] } }));
  add('face_pull', standing({ cable: [190, 58], cableTo: 'mid', hold: 'rope', handsZ: 4, cam: [0.55, 0.12, 0.83], target: { shoulders: 1, traps: 1, 'middle back': 2 },
    a: { t: -6, ua: [92, 92], fa: [94, 94], abd: [6, 6], th: [4, -10], sh: [-2, 8] },
    b: { t: -6, ua: [96, 96], fa: [168, 168], abd: [70, 70], fabd: [30, 30], th: [4, -10], sh: [-2, 8] } }));
  add('rear_delt_fly', standing({ hold: 'db', cam: [0.45, 0.35, 0.83],
    a: { t: 76, hd: -12, ua: [0, 0], fa: [0, 0], abd: [6, 6], th: [18, 18], sh: [-8, -8] },
    b: { t: 76, hd: -12, ua: [0, 0], fa: [0, 0], abd: [78, 78], th: [18, 18], sh: [-8, -8] } }));
  // Farmer's walk: tall, shoulders down, a weight hanging at each side; walks in place with short steps.
  const carry = (hold) => standing({ hold, handsZ: 24, target: { forearms: 1, traps: 1, abdominals: 2, glutes: 2 }, cam: [0.78, 0.12, 0.62], period: 1300,
    a: { t: 2, hd: 0, ua: [4, -2], fa: [2, 0], abd: [4, 4], th: [28, -18], sh: [-4, -30] },
    b: { t: 2, hd: 0, ua: [-2, 4], fa: [0, 2], abd: [4, 4], th: [-18, 28], sh: [-30, -4] } });
  add('farmers_walk', carry('db'));
  add('kb_farmers_walk', carry('kb'));
  // v4.1.2: arms crossed on the chest and riding along with the body (the crunch's arms, turned face down), not waving in the air
  const BX = { ua: [-69, -69], abd: [-14, -14], fa: [76, 76], fabd: [-51, -51] };
  add('back_ext', { root: 'hip', at: [110, 128], bench: { x0: 30, x1: 116, top: 140 }, target: { 'lower back': 1, glutes: 2, hamstrings: 2 }, cam: BACKCAM, armsRef: 90,
    a: Object.assign({ t: 150, hd: 10, th: [-90, -90], sh: [-90, -90] }, BX),
    b: Object.assign({ t: 88, hd: 0, th: [-90, -90], sh: [-90, -90] }, BX) });

  // ---------------- biceps ----------------
  copy('hammer_curl', 'db_curl', { target: { biceps: 1, forearms: 1 } });
  copy('reverse_curl', 'db_curl', { target: { forearms: 1, biceps: 2 } });
  copy('bb_curl', 'db_curl', { hold: 'bar', handsZ: 18 });
  copy('cable_curl', 'db_curl', { hold: 'cbar', handsZ: 14, cable: [150, 182], cableTo: 'mid' });
  copy('rope_hammer_curl', 'db_curl', { hold: 'rope', handsZ: 4, cable: [150, 182], cableTo: 'mid', target: { biceps: 1, forearms: 1 } });
  add('incline_curl', { clearSide: 1, root: 'hip', at: [96, 140], incline: { x: 92, angle: 55, seat: 152 }, hold: 'db', cam: [0.55, 0.12, 0.83],
    a: { t: -38, hd: 10, ua: [-6, -6], fa: [-4, -4], th: [86, 86], sh: [10, 10] },
    b: { t: -38, hd: 10, ua: [-6, -6], fa: [140, 140], th: [86, 86], sh: [10, 10] } });
  add('conc_curl', { root: 'hip', at: [92, 140], bench: { x0: 50, x1: 130, top: 152 }, hold: 'db1', freeHand: 'flat', cam: FRONTCAM, // free hand rests on its knee (it used to float out past it)
    a: { t: 42, hd: -18, ua: [12, -38], fa: [4, 70], th: [84, 84], sh: [8, 8], labd: [14, 14] },
    b: { t: 42, hd: -18, ua: [12, -38], fa: [150, 70], th: [84, 84], sh: [8, 8], labd: [14, 14] } });

  // ---------------- chest ----------------
  const BENCH_BB = { x0: 30, x1: 120, top: 140 };
  copy('bb_bench', 'db_bench', { hold: 'bar', handsZ: 26 });
  copy('close_grip_bench', 'db_bench', { hold: 'bar', handsZ: 12, target: { triceps: 1, chest: 2, shoulders: 2 } });
  const floorPress = (hold, hz) => ({ root: 'hip', at: [100, FL - 12], mat: [20, 190], hold, handsZ: hz, cam: HIGHCAM,
    a: { t: -90, ua: [0, 0], abd: [62, 62], fa: [180, 180], fabd: [0, 0], th: [138, 132], sh: [24, 20] },
    b: { t: -90, ua: [180, 180], abd: [4, 4], fa: [180, 180], th: [138, 132], sh: [24, 20] } });
  add('db_floor_press', floorPress('db'));
  add('bb_floor_press', floorPress('bar', 24));
  add('db_incline', { root: 'hip', at: [104, 140], incline: { x: 100, angle: 38, seat: 152 }, hold: 'db', cam: [0.35, 0.4, 0.86],
    a: { t: -56, hd: 6, ua: [72, 72], fa: [176, 176], th: [86, 86], sh: [10, 10] },
    b: { t: -56, hd: 6, ua: [168, 168], fa: [172, 172], th: [86, 86], sh: [10, 10] } });
  add('db_fly', { root: 'hip', at: [100, 126], bench: { x0: 30, x1: 118, top: 140 }, hold: 'db', cam: [0.2, 0.7, 0.68],
    a: { t: -90, ua: [180, 180], fa: [180, 180], abd: [78, 78], th: [62, 52], sh: [2, -4] },
    b: { t: -90, ua: [180, 180], fa: [180, 180], abd: [6, 6], th: [62, 52], sh: [2, -4] } });
  add('floor_fly', Object.assign({}, D.db_fly, { root: 'hip', at: [100, FL - 12], bench: null, mat: [20, 190],
    a: Object.assign({}, D.db_fly.a, { abd: [72, 72], th: [138, 132], sh: [24, 20] }), b: Object.assign({}, D.db_fly.b, { th: [138, 132], sh: [24, 20] }) }));
  add('cable_press', standing({ cable: [16, 76, 30], cableTo: 'hand0', hold: 'handle', handsZ: null,
    a: { t: 10, ua: [-30, -30], abd: [42, 42], fa: [92, 92], fabd: [0, 0], th: [12, -16], sh: [-8, 8] },
    b: { t: 10, ua: [84, 84], abd: [8, 8], fa: [86, 86], th: [12, -16], sh: [-8, 8] } }));
  add('cable_fly', standing({ thumbUp: true, cable: [96, 40, 70], cableTo: 'hand0', hold: 'handle', handsZ: null, cam: [0.97, 0.16, 0.18], mocap: null, // v4.4: drawn motion — wide stretch to hands meeting in front of the chest
    a: { t: 6, hd: -2, ua: [98, 98], fa: [104, 104], abd: [94, 94], fabd: [74, 74], th: [10, -14], sh: [-6, 6] },
    b: { t: 14, hd: 6, ua: [88, 88], fa: [86, 86], abd: [4, 4], fabd: [-16, -16], th: [10, -14], sh: [-6, 6] } }));
  add('low_high_fly', standing({ cable: [96, 178, 70], cableTo: 'hand0', hold: 'handle', handsZ: null, cam: FRONTCAM,
    a: { t: 4, ua: [30, 30], fa: [30, 30], abd: [58, 58], th: [8, -12], sh: [-4, 6] },
    b: { t: 4, ua: [128, 128], fa: [128, 128], abd: [6, 6], th: [8, -12], sh: [-4, 6] } }));
  const pushup = (hand, knees, over) => Object.assign({ root: 'hand0', at: [140, FL - 3.5], cam: [0.35, 0.3, 0.89],
    fit: [{ j: 'hand0', y: hand }, { j: knees ? 'knee1' : 'ankle1', y: FL }],
    a: { t: 80, hd: 8, ua: [0, 0], fa: [0, 0], th: knees ? [-80, -80] : [-80, -80], sh: knees ? [-150, -150] : [-80, -80] },
    b: { t: 90, hd: 8, ua: [-78, -78], fa: [4, 4], abd: [24, 24], th: knees ? [-90, -90] : [-90, -90], sh: knees ? [-160, -160] : [-90, -90] } }, over);
  add('pushup', pushup(FL));
  add('knee_pushup', pushup(FL, true));
  add('incline_pushup', pushup(140, false, { bench: { at: 'hand0', top: 140, w: 60, side: 'right' } }));
  add('pike_pushup', { root: 'hand0', at: [140, FL - 3.5], fit: [{ j: 'hand0', y: FL }, { j: 'ankle1', y: FL }], target: { shoulders: 1, triceps: 2 }, cam: [0.3, 0.2, 0.93],
    a: { t: 140, hd: 0, ua: [40, 40], fa: [40, 40], th: [-40, -40], sh: [-40, -40] },
    b: { t: 152, hd: 0, ua: [-40, -40], fa: [64, 64], abd: [24, 24], th: [-40, -40], sh: [-40, -40] } });

  // ---------------- shoulders ----------------
  const press = (seated, hold, hz) => Object.assign(seated ? { root: 'hip', at: [96, 140], bench: { x0: 60, x1: 132, top: 152 } } : standing({}), { hold, handsZ: hz, cam: FRONTCAM,
    a: Object.assign(seated ? { th: [86, 86], sh: [8, 8] } : {}, { t: 0, ua: [6, 6], abd: [80, 80], fa: [178, 178], fabd: [8, 8] }),
    b: Object.assign(seated ? { th: [86, 86], sh: [8, 8] } : {}, { t: 0, ua: [178, 178], abd: [14, 14], fa: [178, 178], fabd: [8, 8] }) });
  add('db_shoulder_press', press(true, 'db'));
  add('standing_db_press', press(false, 'db'));
  add('bb_ohp', standing({ hold: 'bar', handsZ: 21,
    a: { t: 0, ua: [22, 22], fa: [168, 168] }, b: { t: 0, ua: [178, 178], fa: [178, 178] } }));
  add('kb_press', { root: 'knee0', at: [96, FL - 5.5], hold: 'kb1', cam: FRONTCAM,
    a: { t: 0, ua: [6, 4], abd: [72, 0], fa: [176, 2], fabd: [6, 0], th: [0, 86], sh: [-90, 0] },
    b: { t: 0, ua: [176, 4], abd: [8, 0], fa: [178, 2], fabd: [4, 0], th: [0, 86], sh: [-90, 0] } });
  add('landmine_press', standing({ hold: 'landmine', handsZ: 10, landPivot: [290], // the anchor is in front: he presses up and toward it, and the bar keeps one length (~7 ft)
    a: { t: 18, ua: [-20, 4], fa: [150, 2], th: [12, -16], sh: [-8, 8] },
    b: { t: 18, ua: [132, 4], fa: [134, 2], th: [12, -16], sh: [-8, 8] } }));
  add('db_lateral', standing({ hold: 'db', cam: FRONTCAM,
    a: { ua: [4, 4], fa: [4, 4], abd: [10, 10] }, b: { ua: [4, 4], fa: [8, 8], abd: [84, 84] } }));
  add('cable_lateral', standing({ hold: 'handle', cable: [100, 180, -40], cableTo: 'hand0', handsZ: null, cam: FRONTCAM,
    a: { ua: [4, 4], fa: [4, 4], abd: [-16, 6] }, b: { ua: [4, 4], fa: [6, 4], abd: [84, 6] } }));
  add('db_front_raise', standing({ hold: 'db',
    a: { ua: [4, 4], fa: [2, 2] }, b: { ua: [94, 94], fa: [94, 94] } }));

  // ---------------- triceps ----------------
  copy('bar_pushdown', 'rope_pushdown', { hold: 'cbar', handsZ: 12 });
  add('cable_kickback', standing({ cable: [190, 180], hold: 'handle', handsZ: null, cam: [0.3, 0.2, 0.93],
    a: { t: 58, hd: -10, ua: [-58, 4], fa: [0, 2], th: [14, -10], sh: [-8, 4] },
    b: { t: 58, hd: -10, ua: [-62, 4], fa: [-58, 2], th: [14, -10], sh: [-8, 4] } }));
  copy('db_kickback', 'cable_kickback', { cable: null, hold: 'db1', a: { t: 72, ua: [-72, 4] }, b: { t: 72, ua: [-76, 4], fa: [-72, 2] } });
  add('oh_cable_ext', standing({ cable: [14, 172], cableTo: 'mid', hold: 'rope', handsZ: 4, cam: [0.55, 0.1, 0.83],
    a: { t: 22, hd: -4, ua: [160, 160], fa: [-30, -30], th: [16, -18], sh: [-8, 10] },
    b: { t: 22, hd: -4, ua: [150, 150], fa: [-210, -210], th: [16, -18], sh: [-8, 10] } }));
  add('db_oh_ext', standing({ hold: 'goblet', handsZ: 4,
    a: { t: 0, ua: [172, 172], fa: [-20, -20] }, b: { t: 0, ua: [176, 176], fa: [-184, -184] } }));
  add('skullcrusher', { root: 'hip', at: [100, 126], bench: { x0: 30, x1: 118, top: 140 }, hold: 'db', handsZ: 10, cam: [0.25, 0.55, 0.8],
    a: { t: -90, ua: [-160, -160], fa: [-112, -112], th: [62, 52], sh: [2, -4] },
    b: { t: -90, ua: [-166, -166], fa: [-170, -170], th: [62, 52], sh: [2, -4] } });
  add('dip', { root: 'mid', at: [100, 104], dips: { y: 101 }, cam: [0.45, 0.15, 0.88],
    a: { t: 4, ua: [2, 2], fa: [0, 0], th: [8, 4], sh: [-60, -56] },
    b: { t: 16, ua: [-62, -62], fa: [6, 6], th: [14, 10], sh: [-66, -60] } });

  // ---------------- hamstrings & glutes ----------------
  copy('bb_rdl', 'db_rdl', { hold: 'bar', handsZ: 22 });
  copy('stiff_leg_dl', 'db_rdl', { hold: 'bar', handsZ: 22, b: { th: [12, 10], sh: [0, 0] } });
  copy('kb_deadlift', 'db_rdl', { hold: 'kbmid', handsZ: 4, b: { t: 58, th: [40, 38], sh: [-16, -14] } });
  add('sl_rdl', standing({ hold: 'db', root: 'ankle', ground: ['ankle0'], cam: BACKCAM,
    a: { t: 0, ua: [4, 2], fa: [2, 0], th: [0, 0], sh: [0, 0] },
    b: { t: 84, hd: -12, ua: [0, 0], fa: [0, 0], th: [16, -78], sh: [-6, -80] } }));
  add('cable_leg_curl', standing({ root: 'ankle1', ground: ['ankle1'], cable: [150, 180], cableTo: 'ankle0', cam: [0.2, 0.2, 0.96],
    a: { t: 12, ua: [62, 62], fa: [84, 84], th: [0, 0], sh: [0, 0] },
    b: { t: 12, ua: [62, 62], fa: [84, 84], th: [-6, 0], sh: [-110, 0] } }));
  const bridge = (bench, hold, oneLeg) => ({ root: 'sho', at: [60, (bench ? 140 : FL) - 13], fit: [{ j: 'sho', y: bench ? 140 : FL }, { j: oneLeg ? 'ankle1' : 'ankle0', y: FL }],
    hold, cam: [0.3, 0.3, 0.9], target: { glutes: 1, hamstrings: 2 },
    bench: bench ? { at: 'sho', top: 140, w: 70 } : null, mat: bench ? null : [20, 190],
    a: { t: -64, ua: [70, 70], fa: [74, 74], abd: [14, 14], th: [oneLeg ? 150 : 100, 100], sh: [oneLeg ? 140 : 0, 0] },
    b: { t: -96, ua: [98, 98], fa: [96, 96], abd: [14, 14], th: [oneLeg ? 90 : 76, 76], sh: [oneLeg ? 90 : -6, -6] } });
  add('hip_thrust', bridge(true, 'hipbar'));
  add('db_hip_thrust', bridge(true, 'hipdb'));
  add('glute_bridge', bridge(false));
  add('db_glute_bridge', bridge(false, 'hipdb'));
  add('sl_glute_bridge', bridge(false, null, true));
  add('pull_through', standing({ cable: [10, 176], cableTo: 'mid', hold: 'rope', handsZ: 4, cam: [0.5, 0.2, 0.84],
    a: { t: 76, hd: -16, ua: [-24, -24], fa: [-20, -20], th: [24, 24], sh: [-10, -10], labd: [12, 12] },
    b: { t: 0, ua: [8, 8], fa: [10, 10], th: [0, 0], sh: [0, 0], labd: [12, 12] } }));
  add('kb_swing', standing({ hold: 'kbmid', handsZ: 4,
    a: { t: 66, hd: -14, ua: [-28, -28], fa: [-24, -24], th: [28, 28], sh: [-14, -14], labd: [12, 12] },
    b: { t: -4, ua: [92, 92], fa: [92, 92], th: [0, 0], sh: [0, 0], labd: [12, 12] } }));
  add('cable_kickback_glute', standing({ root: 'ankle1', ground: ['ankle1'], cable: [152, 182], cableTo: 'ankle0', cam: [0.2, 0.2, 0.96],
    a: { t: 16, ua: [66, 66], fa: [86, 86], th: [6, 0], sh: [0, 0] },
    b: { t: 20, ua: [66, 66], fa: [86, 86], th: [-42, 0], sh: [-36, 0] } }));
  add('cable_abduction', standing({ root: 'ankle1', ground: ['ankle1'], cable: [100, 182, -46], cableTo: 'ankle0', cam: FRONTCAM,
    a: { t: 0, ua: [4, 30], fa: [2, 60], abd: [0, 40], labd: [-6, 0] },
    b: { t: 0, ua: [4, 30], fa: [2, 60], abd: [0, 40], labd: [38, 0] } }));
  const allFours = (a, b, over) => Object.assign({ root: 'hand0', at: [150, FL - 3.5], fit: [{ j: 'hand0', y: FL }, { j: 'knee1', y: FL }], cam: [0.3, 0.3, 0.9], target: { glutes: 1, hamstrings: 2 },
    a: Object.assign({ t: 90, hd: 4, ua: [0, 0], fa: [0, 0], th: [0, 0], sh: [-90, -90] }, a), b: Object.assign({ t: 90, hd: 4, ua: [0, 0], fa: [0, 0], th: [0, 0], sh: [-90, -90] }, b) }, over);
  add('donkey_kick', allFours({}, { th: [-92, 0], sh: [-180, -90] }));
  add('fire_hydrant', allFours({}, { labd: [62, 0], slabd: [0, 0] }, { cam: [-0.88, 0.38, 0.28] }));
  add('clamshell', { root: 'hip', at: [100, FL - 12], roll: 90, ground: ['hip', 'elb1', 'hand1'], mat: [20, 190], cam: [0.82, 0.4, 0.42], target: { glutes: 1 },
    a: { t: -90, ua: [62, -176], fa: [80, -120], abd: [-35, 0], fabd: [-62, 0], th: [140, 140], sh: [50, 50], labd: [0, 0] },
    b: { t: -90, ua: [62, -176], fa: [80, -120], abd: [-35, 0], fabd: [-62, 0], th: [140, 140], sh: [50, 50], labd: [40, 0], slabd: [-45, 0] } }); // the shin turns back so the feet stay together and only the knee opens (it used to kick the whole leg up)

  // ---------------- quads ----------------
  const squat = (hold, hz, arms, over) => Object.assign(standing({ hold, handsZ: hz }), {
    a: Object.assign({ t: 4, th: [0, 0], sh: [0, 0] }, arms.a), b: Object.assign({ t: 30, hd: -10, th: [78, 78], sh: [-30, -30] }, arms.b) }, over);
  const goblet = { a: { ua: [4, 4], fa: [142, 142] }, b: { ua: [-22, -22], fa: [116, 116] } }; // v3.4: bell held off the chest (the 3D model's chest is deeper than the drawn one)
  add('goblet_squat', squat('kbmid', 4, goblet));
  add('db_goblet_squat', squat('goblet', 4, goblet));
  add('box_goblet_squat', squat('kbmid', 4, goblet, { box: { at: 'hip', pose: 'b', dx: -6 } }));
  add('db_squat', squat('db', 24, { a: { ua: [4, 4], fa: [0, 0] }, b: { ua: [6, 6], fa: [0, 0] } }));
  add('bw_squat', squat(null, null, { a: { ua: [6, 6], fa: [6, 6] }, b: { ua: [92, 92], fa: [92, 92] } }));
  add('back_squat', squat('backbar', null, { a: { ua: [-40, -40], abd: [55, 55], fa: [150, 150] }, b: { ua: [-40, -40], abd: [55, 55], fa: [150, 150] } }));
  // arms angle a little forward so the hands and weight clear the hips (straight down they sank inside the shorts)
  const sumo = (hold) => Object.assign(squat(hold, 3, { a: { ua: [18, 18], fa: [0, 0] }, b: { ua: [18, 18], fa: [0, 0] } }), { cam: FRONTCAM });
  add('kb_sumo_squat', sumo('kbmid')); D.kb_sumo_squat.a.labd = [24, 24]; D.kb_sumo_squat.b = Object.assign(D.kb_sumo_squat.b, { labd: [30, 30], t: 14 });
  add('db_sumo_squat', sumo('goblet')); D.db_sumo_squat.a.labd = [24, 24]; D.db_sumo_squat.b = Object.assign(D.db_sumo_squat.b, { labd: [30, 30], t: 14 });
  const lunge = (hold, cross) => standing({ hold, handsZ: hold === 'db' ? 22 : null, ground: ['ankle0'],
    a: { t: 0, ua: [4, 4], th: [0, 0], sh: [0, 0], labd: [0, 0] },
    b: { t: 4, ua: [4, 4], th: [82, -14], sh: [-4, -86], labd: [0, cross ? -22 : 0] } });
  add('reverse_lunge', lunge('db'));
  add('walking_lunge', lunge('db'));
  add('curtsy_lunge', Object.assign(lunge(null, true), { cam: FRONTCAM }));
  add('split_squat', standing({ feet: [null, 'point'], hold: 'db', handsZ: 22, ground: ['ankle0'], box: { x0: 4, x1: 52, top: 150 },
    a: { t: 2, th: [24, -24], sh: [-6, -96] },
    b: { t: 6, th: [82, -2], sh: [-12, -100] } }));
  add('step_up', { root: 'ankle0', at: [132, 150 - 5.5], box: { x0: 112, x1: 162, top: 150 }, hold: 'db', handsZ: 22,
    a: { t: 18, ua: [4, 4], fa: [0, 0], th: [86, -4], sh: [-14, 2] },
    b: { t: 0, ua: [4, 4], fa: [0, 0], th: [2, 70], sh: [0, 0] } });
  // Terminal knee extension: cable anchored in front at knee height, looped behind the working knee.
  // Stand on that foot, other foot back on its toes; push the knee back from slightly bent to locked straight.
  add('tke', standing({ cable: [178, 146], cableTo: 'kneeback', target: { quadriceps: 1 }, ground: ['ankle0'], cam: [0.25, 0.2, 0.95], period: 2200,
    // v3.4: hands on hips; a short range (about 30° of knee bend to locked) so the hips barely move and it reads as a knee lock-out
    a: { t: 4, ua: [-8, -8], abd: [30, 30], fa: [10, 10], fabd: [-50, -50], th: [16, -12], sh: [-14, -46] },
    b: { t: 2, ua: [-8, -8], abd: [30, 30], fa: [10, 10], fabd: [-50, -50], th: [-3, -12], sh: [2, -46] } }));
  add('db_thruster', standing({ hold: 'db', handsZ: 21,
    a: { t: 28, hd: -10, ua: [20, 20], fa: [168, 168], th: [78, 78], sh: [-30, -30] },
    b: { t: 0, ua: [178, 178], fa: [178, 178], th: [0, 0], sh: [0, 0] } }));
  add('db_calf_raise', standing({ hold: 'db', handsZ: 24, target: { calves: 1 }, a: { heel: 0 }, b: { heel: 8 } }));
  copy('sl_calf_raise', 'db_calf_raise', { ground: ['ankle0'], a: { th: [0, -40], sh: [0, -100], heel: 0 }, b: { th: [0, -40], sh: [0, -100], heel: 8 } });

  // ---------------- core ----------------
  add('ab_wheel', { root: 'knee0', at: [70, FL - 5.5], hold: 'wheel', fit: [{ j: 'knee0', y: FL }, { j: 'mid', y: FL, pad: 15 }], cam: [0.3, 0.25, 0.92],
    a: { t: 34, hd: -10, ua: [0, 0], fa: [0, 0], th: [8, 8], sh: [-92, -92] },
    b: { t: 82, hd: 0, ua: [100, 100], fa: [100, 100], th: [-62, -62], sh: [-92, -92] } });
  add('cable_crunch', { root: 'knee0', at: [100, FL - 5.5], cable: [150, 10], cableTo: 'mid', hold: 'rope', handsZ: 4, cam: [0.4, 0.2, 0.9],
    a: { t: 8, ua: [150, 150], fa: [-110, -110], th: [0, 0], sh: [-92, -90] },
    b: { t: 72, hd: -14, ua: [110, 110], fa: [-160, -160], th: [-6, -6], sh: [-92, -90] } });
  add('woodchop', standing({ cable: [100, 18, -76], cableTo: 'mid', hold: 'handle', handsZ: 4, cam: FRONTCAM,
    a: { t: 0, tw: -48, hc: [20, 24, -24], labd: [12, 12] },
    m: { t: 5, tw: -3, hc: [38, -8, 0], labd: [12, 12] },
    b: { t: 10, tw: 42, hc: [20, -36, 22], labd: [12, 12] } }));
  add('plank', { root: 'elb0', at: [140, FL - 4.5], fit: [{ j: 'elb0', y: FL }, { j: 'ankle1', y: FL }], mat: [20, 190], cam: [0.35, 0.25, 0.9], target: { abdominals: 1, obliques: 2, shoulders: 2 }, period: 3600,
    a: { t: 86, hd: 4, ua: [0, 0], fa: [90, 90], th: [-86, -86], sh: [-86, -86] },
    b: { t: 84, hd: 4, ua: [2, 2], fa: [90, 90], th: [-86, -86], sh: [-86, -86] } });
  // the support arm points out to the side before the roll, so after it it stands under the shoulder; the fit lifts the hips until elbow and foot both touch (it used to lie flat)
  add('side_plank', Object.assign({}, D.plank, { roll: -90, fit: [{ j: 'elb0', y: FL }, { j: 'ankle0', y: FL }], ground: ['elb0', 'ankle0'], mat: [0, 190], cam: [0.4, 0.22, 0.89], target: { obliques: 1, abdominals: 2, glutes: 2 },
    a: { t: 86, hd: 0, ua: [0, -92], fa: [90, -92], abd: [90, 0], fabd: [20, 0], th: [-86, -86], sh: [-86, -86] }, b: { t: 80, hd: 0, ua: [0, -92], fa: [90, -92], abd: [90, 0], fabd: [20, 0], th: [-80, -80], sh: [-80, -80] } }));
  const supine = (a, b, over) => Object.assign({ root: 'hip', at: [100, FL - 12], mat: [20, 190], cam: HIGHCAM, a: Object.assign({ t: -90 }, a), b: Object.assign({ t: -90 }, b) }, over);
  add('dead_bug', supine({ ua: [180, 180], fa: [180, 180], th: [180, 180], sh: [90, 90] }, { ua: [262, 180], fa: [262, 180], th: [180, 104], sh: [90, 100] }, { target: { abdominals: 1, obliques: 2 } }));
  add('crunch', supine({ ua: [111, 111], abd: [-14, -14], fa: [-104, -104], fabd: [-51, -51], th: [136, 132], sh: [22, 18] }, { t: -58, hd: -8, ua: [111, 111], abd: [-14, -14], fa: [-104, -104], fabd: [-51, -51], th: [136, 132], sh: [22, 18] }, { target: { abdominals: 1 }, armsRef: -90 }));
  add('bicycle_crunch', supine({ t: -45, tw: 36, ua: [-99, -99], abd: [19, -20], fa: [54, 54], fabd: [-68, -68], th: [212, 114], sh: [100, 114] }, { t: -45, tw: -36, ua: [-99, -99], abd: [-20, 19], fa: [54, 54], fabd: [-68, -68], th: [114, 212], sh: [114, 100] }, { target: { abdominals: 1, obliques: 1 }, armsRef: -90 }));
  add('leg_raise', supine({ ua: [88, 88], abd: [12, 12], fa: [90, 90], th: [94, 94], sh: [92, 92] }, { ua: [88, 88], abd: [12, 12], fa: [90, 90], th: [176, 176], sh: [176, 176] }, { target: { abdominals: 1 } }));
  add('flutter_kick', supine({ ua: [88, 88], abd: [12, 12], fa: [90, 90], th: [112, 92], sh: [112, 92] }, { ua: [88, 88], abd: [12, 12], fa: [90, 90], th: [92, 112], sh: [92, 112] }, { target: { abdominals: 1 }, period: 1400 }));
  add('russian_twist', { root: 'hip', at: [100, FL - 12], ground: ['hip'], mat: [20, 190], hold: 'goblet', handsZ: 4, cam: FRONTCAM, target: { obliques: 1, abdominals: 1 },
    a: { t: -40, tw: -44, ua: [70, 70], fa: [104, 104], th: [140, 140], sh: [80, 80] },
    b: { t: -40, tw: 44, ua: [70, 70], fa: [104, 104], th: [140, 140], sh: [80, 80] } });
  add('superman', { feet: 'point', root: 'hip', at: [100, FL - 12], ground: ['hip'], mat: [20, 190], cam: [0.4, 0.3, 0.87], target: { 'lower back': 1, glutes: 2 },
    a: { t: 90, hd: 0, ua: [94, 94], fa: [94, 94], th: [-90, -90], sh: [-90, -90] },
    b: { t: 80, hd: -10, ua: [106, 106], fa: [108, 108], th: [-104, -104], sh: [-106, -106] } });
  add('mountain_climber', { root: 'hand0', at: [150, FL - 3.5], cam: [0.35, 0.3, 0.89], target: { abdominals: 1, quadriceps: 2, shoulders: 2 }, period: 1300,
    a: { t: 76, hd: 6, ua: [0, 0], fa: [0, 0], th: [40, -76], sh: [-110, -76], fit: [{ j: 'hand0', y: FL }, { j: 'ankle1', y: FL }] },
    b: { t: 76, hd: 6, ua: [0, 0], fa: [0, 0], th: [-76, 40], sh: [-76, -110], fit: [{ j: 'hand0', y: FL }, { j: 'ankle0', y: FL }] } });
  add('star_jump', standing({ cam: FRONTCAM, target: { quadriceps: 2, calves: 2, shoulders: 2 }, period: 1200,
    a: { ua: [4, 4], fa: [4, 4], abd: [6, 6], labd: [2, 2] },
    b: { ua: [4, 4], fa: [4, 4], abd: [150, 150], labd: [20, 20] } }));

  // ---------------- lifts imported from Fitbod (custom ids "fb_" + name) ----------------
  const back3 = { a: { ua: [-40, -40], abd: [55, 55], fa: [150, 150] } };
  copy('fb_barbellinclinebenchpress', 'db_incline', { hold: 'bar', handsZ: 24 });
  copy('fb_arnolddumbbellpress', 'db_shoulder_press', { a: { ua: [24, 24], abd: [8, 8], fa: [172, 172], fabd: [0, 0] } });
  add('fb_deadlift', standing({ clearSide: 1, hold: 'bar', handsZ: 22, target: { hamstrings: 1, glutes: 1, 'lower back': 1, quadriceps: 2, traps: 2 }, cam: [0.45, 0.15, 0.88],
    a: { t: 58, hd: -14, ua: [0, 0], fa: [0, 0], th: [58, 58], sh: [-22, -22] },
    b: { t: 0, ua: [4, 4], fa: [2, 2], th: [0, 0], sh: [0, 0] } }));
  copy('fb_sumodeadlift', 'fb_deadlift', { handsZ: 10, cam: FRONTCAM, a: { t: 42, th: [62, 62], labd: [28, 28] }, b: { labd: [24, 24] } });
  add('fb_frontsquat', standing({ hold: 'bar', handsZ: 21, target: { quadriceps: 1, glutes: 2, abdominals: 2 },
    a: { t: 2, ua: [74, 74], fa: [-176, -176], th: [0, 0], sh: [0, 0] },
    b: { t: 16, hd: -6, ua: [80, 80], fa: [-178, -178], th: [80, 80], sh: [-30, -30] } }));
  const gm = (hold, arms) => standing({ hold, handsZ: hold === 'goblet' ? 4 : null, target: { hamstrings: 1, 'lower back': 1, glutes: 2 }, cam: BACKCAM,
    a: Object.assign({ t: 0, th: [0, 0], sh: [0, 0] }, arms), b: Object.assign({ t: 76, hd: -10, th: [14, 14], sh: [-6, -6] }, arms) });
  add('fb_goodmorning', gm('backbar', back3.a));
  add('fb_stiffleggedbarbellgoodmorning', gm('backbar', back3.a));
  add('fb_dumbbellgoodmorning', gm('goblet', { ua: [8, 8], fa: [146, 146] })); D.fb_dumbbellgoodmorning.b = Object.assign({}, D.fb_dumbbellgoodmorning.b, { ua: [-68, -68], fa: [70, 70] });
  add('fb_barbellshrug', standing({ hold: 'bar', handsZ: 22, target: { traps: 1, forearms: 2 }, cam: [-0.35, 0.4, 0.85], period: 1800,
    a: { t: 0, ua: [2, 2], fa: [0, 0], shrug: 0 }, b: { t: 0, ua: [2, 2], fa: [0, 0], shrug: 6 } }));
  add('fb_uprightrow', standing({ hold: 'bar', handsZ: 14, gripZ: 14, hpUp: 0.35, target: { shoulders: 1, traps: 1, biceps: 2 }, cam: FRONTCAM, // hands stay put on the bar, it slides up the body to the chest, elbows lead
    a: { t: 0, hp: [17, -47] },
    b: { t: 0, hp: [18, -9] } }));
  copy('fb_barbelllunge', 'reverse_lunge', { hold: 'backbar', handsZ: null, a: back3.a, b: Object.assign({}, D.reverse_lunge.b, back3.a) });
  copy('fb_standingbarbellcalfraise', 'db_calf_raise', { hold: 'backbar', handsZ: null, a: Object.assign({ heel: 0 }, back3.a), b: Object.assign({ heel: 8 }, back3.a) });
  copy('fb_declinepushup', 'pushup', { fit: [{ j: 'hand0', y: FL }, { j: 'ankle1', y: 140 }], bench: { at: 'ankle1', top: 140, w: 60 } });
  copy('fb_diamondpushup', 'pushup', { handsZ: 6, target: { triceps: 1, chest: 2 }, b: { abd: [0, 0] } });
  copy('fb_triceppushup', 'pushup', { handsZ: 14, target: { triceps: 1, chest: 2 }, b: { abd: [0, 0] } });
  copy('fb_renegaderow', 'pushup', { hold: 'db', cam: [0.5, 0.3, -0.81], target: { lats: 1, abdominals: 2, biceps: 2 }, // v4.4: full row — elbow drives past the ribs, dumbbell to the hip
    a: { t: 80, hd: 8, ua: [0, 0], fa: [0, 0], th: [-80, -80], sh: [-80, -80], abd: [6, 6] },
    b: { t: 80, hd: 8, ua: [0, -74], fa: [0, 92], abd: [6, 26], th: [-80, -80], sh: [-80, -80] } });
  const invRow = { root: 'mid', clearSide: 1, at: [110, 112], pullbar: { y: 110, x: 110 }, fit: [{ j: 'mid', y: 112, pad: 0 }, { j: 'ankle1', y: FL }], target: { lats: 1, biceps: 2, 'middle back': 1 }, cam: [0.35, 0.2, 0.91],
    a: { t: -76, hp: [50, -2], th: [102, 102], sh: [102, 102] },
    b: { t: -80, hp: [17, -17], th: [100, 100], sh: [100, 100] } };
  add('fb_australianchinup', invRow);
  add('fb_trxrow', Object.assign({}, invRow, { gripZ: 16, pullbar: null, straps: { x: 110, y: -30 } }));
  add('fb_loopbandstandingchestpress', Object.assign({}, D.cable_press, { cable: null, band: true }));
  add('fb_burpee', standing({ target: { quadriceps: 1, chest: 2, abdominals: 2 }, period: 2600, ground: ['ankle0', 'ankle1', 'hand0', 'hand1'],
    a: { at: [100, 180], t: 0, hd: 0, ua: [170, 170], fa: [170, 170], th: [0, 0], sh: [0, 0], heel: 0 },
    m: { at: [100, 180], t: 70, hd: -10, ua: [0, 0], fa: [0, 0], th: [90, 90], sh: [-20, -20], heel: 0 },
    b: { at: [-6, 180], t: 80, hd: 8, ua: [0, 0], fa: [0, 0], th: [-80, -80], sh: [-80, -80], heel: 0, fit: [{ j: 'hand0', y: FL }, { j: 'ankle1', y: FL }] } }));
  // crouch on the floor, jump in an arc onto the box, stand tall on it, hop back down (it used to squat beside the box and never leave the floor)
  const jump = { root: 'ankle', at: [96, 180], box: { x0: 130, x1: 180, top: 146 }, hop: 28, target: { quadriceps: 1, glutes: 1, calves: 2 },
    a: { at: [96, 180], t: 34, hd: -10, ua: [-40, -40], fa: [-20, -20], th: [74, 74], sh: [-30, -30] },
    b: { at: [155, 140], t: 4, ua: [24, 24], fa: [40, 40], th: [8, 8], sh: [-4, -4] } };
  add('fb_boxjump', jump);
  add('fb_1stepboxjump', jump);
  add('fb_legpullin', { root: 'hip', at: [100, FL - 12], ground: ['hip', 'mid'], mat: [20, 190], cam: [0.5, 0.25, 0.83], target: { abdominals: 1 },
    a: { t: -50, ua: [-40, -40], fa: [-10, -10], th: [100, 100], sh: [96, 96] },
    b: { t: -40, ua: [-40, -40], fa: [-10, -10], th: [150, 150], sh: [60, 60] } });
  add('fb_situp', supine({ ua: [111, 111], abd: [-14, -14], fa: [-104, -104], fabd: [-51, -51], th: [136, 132], sh: [22, 18] }, { t: -12, hd: -10, ua: [111, 111], abd: [-14, -14], fa: [-104, -104], fabd: [-51, -51], th: [136, 132], sh: [22, 18] }, { target: { abdominals: 1 }, armsRef: -90 }));
  // ---------------- v4.0: new library exercises ----------------
  // shoulders
  add('standing_arnold', Object.assign({}, D.standing_db_press, { a: Object.assign({}, D.standing_db_press.a, { ua: [24, 24], abd: [8, 8], fa: [172, 172], fabd: [0, 0] }) }));
  add('sa_db_press', standing({ hold: 'db1', cam: FRONTCAM, target: { shoulders: 1, triceps: 2, obliques: 2 },
    a: { t: 0, ua: [6, 4], abd: [76, 4], fa: [178, 2], fabd: [8, 0] }, b: { t: 0, ua: [178, 4], abd: [12, 4], fa: [178, 2], fabd: [6, 0] } }));
  add('seated_rear_delt', { root: 'hip', at: [96, 140], bench: { x0: 60, x1: 132, top: 152 }, hold: 'db', cam: [0.45, 0.4, 0.8], target: { shoulders: 1, traps: 2, 'middle back': 2 },
    a: { t: 72, hd: -14, ua: [0, 0], fa: [0, 0], abd: [6, 6], th: [86, 86], sh: [8, 8] },
    b: { t: 72, hd: -14, ua: [0, 0], fa: [0, 0], abd: [76, 76], th: [86, 86], sh: [8, 8] } });
  copy('underhand_rear_delt', 'rear_delt_fly', {});
  add('cable_rear_delt_fly', standing({ cable: [170, 70, 60], cableTo: 'hand0', hold: 'handle', handsZ: null, cam: FRONTCAM, target: { shoulders: 1, traps: 2, 'middle back': 2 },
    a: { t: 4, ua: [92, 92], fa: [92, 92], abd: [2, 2], th: [8, -12], sh: [-4, 6] },
    b: { t: 4, ua: [92, 92], fa: [92, 92], abd: [84, 84], th: [8, -12], sh: [-4, 6] } }));
  add('cable_front_raise', standing({ cable: [40, 182], cableTo: 'mid', hold: 'cbar', handsZ: 14, target: { shoulders: 1 },
    a: { ua: [4, 4], fa: [4, 4] }, b: { ua: [94, 94], fa: [94, 94] } }));
  add('lat_to_front', standing({ hold: 'db', cam: [0.7, 0.2, 0.68], target: { shoulders: 1 },
    a: { ua: [4, 4], fa: [8, 8], abd: [84, 84] }, b: { ua: [94, 94], fa: [94, 94], abd: [4, 4] } }));
  copy('btb_cable_lateral', 'cable_lateral', { clearSide: -1, cable: [70, 180, -40], a: { ua: [-8, 4], fa: [-8, 4], abd: [-22, 6] } });
  add('kb_bottoms_up', Object.assign({}, D.kb_press, { target: { shoulders: 1, forearms: 2, triceps: 2 } }));
  const prone = (a, b) => ({ feet: 'point', root: 'hip', at: [100, FL - 12], ground: ['hip'], mat: [20, 190], cam: [0.3, 0.6, 0.74], target: { shoulders: 1, traps: 1, 'middle back': 2 }, period: 2200,
    a: Object.assign({ t: 90, hd: 0, th: [-90, -90], sh: [-90, -90] }, a), b: Object.assign({ t: 90, hd: -6, th: [-90, -90], sh: [-90, -90] }, b) });
  add('prone_y', prone({ ua: [92, 92], fa: [92, 92], abd: [32, 32] }, { ua: [114, 114], fa: [116, 116], abd: [32, 32] }));
  add('prone_t', prone({ ua: [180, 180], fa: [180, 180], abd: [88, 88] }, { ua: [180, 180], fa: [180, 180], abd: [68, 68] }));
  add('prone_w', prone({ ua: [180, 180], abd: [86, 86], fa: [96, 96], fabd: [22, 22] }, { ua: [180, 180], abd: [68, 68], fa: [118, 118], fabd: [22, 22] }));
  // back
  copy('kb_row', 'db_row', { hold: 'kb1' });
  copy('kb_bo_row', 'bb_row', { hold: 'kb', handsZ: 22 });
  copy('rev_bb_row', 'bb_row', { a: { t: 58 }, b: { t: 58, ua: [-78, -78], fa: [10, 10] } });
  copy('pendlay_row', 'bb_row', { a: { t: 86, th: [30, 28], sh: [-14, -12] }, b: { t: 86, th: [30, 28], sh: [-14, -12], ua: [-88, -88] } });
  copy('tbar_row', 'bb_row', { hold: 'landmine', handsZ: 4, landPivot: [8], a: { t: 52, th: [28, 28], sh: [-16, -16] }, b: { t: 52, th: [28, 28], sh: [-16, -16], ua: [-66, -66], fa: [26, 26] } });
  add('hk_cable_row', { root: 'knee0', at: [96, FL - 5.5], cable: [196, 118], hold: 'handle', handsZ: null, cam: [0.4, 0.2, 0.9], target: { lats: 1, 'middle back': 1, biceps: 2 },
    a: { t: 8, tw: 16, ua: [86, 4], fa: [88, 2], th: [0, 86], sh: [-90, 0] },
    b: { t: 4, tw: -14, ua: [-34, 4], fa: [80, 2], th: [0, 86], sh: [-90, 0] } });
  const seatedPD = (hold, hz) => ({ root: 'hip', at: [96, 140], bench: { x0: 64, x1: 128, top: 152 }, cable: [104, 4], colX: 160, cableTo: 'mid', hold, handsZ: hz, cam: [0.5, 0.1, 0.86], target: { lats: 1, biceps: 2, 'middle back': 2 },
    a: { t: -6, ua: [168, 168], fa: [170, 170], th: [86, 86], sh: [6, 6] },
    b: { t: -14, hd: 6, ua: [-10, -10], fa: [150, 150], th: [86, 86], sh: [6, 6] } });
  add('wide_pulldown', seatedPD('cbar', 34));
  add('rev_pulldown', seatedPD('cbar', 14));
  add('vbar_pulldown', seatedPD('handle', 4));
  add('wide_pullup', Object.assign(hang(34, 62, 14), { gripW: 46 }));
  add('neg_pullup', Object.assign(hang(22, 46, 20), { period: 4200, gripW: 37 })); D.neg_pullup = Object.assign({}, D.neg_pullup, { a: D.neg_pullup.b, b: D.neg_pullup.a });
  add('dead_hang', Object.assign(hang(22, 22, 180), { period: 4000 })); D.dead_hang.b = Object.assign({}, D.dead_hang.a, { th: [10, 6], sh: [-32, -28] });
  add('db_pullover', { root: 'hip', at: [100, 126], bench: { x0: 30, x1: 118, top: 140 }, hold: 'goblet', handsZ: 4, cam: [0.25, 0.45, 0.86], target: { lats: 1, chest: 2, triceps: 2 },
    a: { t: -90, ua: [-180, -180], fa: [-180, -180], th: [62, 52], sh: [2, -4] },
    b: { t: -90, ua: [-78, -78], fa: [-84, -84], th: [62, 52], sh: [2, -4] } });
  copy('db_shrug', 'fb_barbellshrug', { hold: 'db', handsZ: 24 });
  // hinges
  copy('db_sldl', 'stiff_leg_dl', { hold: 'db', handsZ: 22 });
  copy('sa_kb_deadlift', 'kb_deadlift', { hold: 'kb1', handsZ: null });
  copy('sl_kb_deadlift', 'sl_rdl', { hold: 'kb1' });
  copy('sa_kb_swing', 'kb_swing', { hold: 'kb1', handsZ: null, a: { ua: [-28, 4], fa: [-24, 2] }, b: { ua: [92, 4], fa: [92, 2] } });
  copy('db_sumo_dl', 'fb_sumodeadlift', { hold: 'goblet', handsZ: 4, b: { ua: [18, 18] } }); // hands clear the hips at lockout (they sank inside the shorts)
  copy('db_rdl_row', 'db_rdl', { b: { ua: [-74, -74], fa: [10, 10] } });
  // legs, arms, chest, core
  add('db_lateral_lunge', standing({ hold: 'goblet', handsZ: 4, root: 'ankle1', ground: ['ankle0', 'ankle1'], cam: FRONTCAM, target: { glutes: 1, quadriceps: 1, adductors: 2 },
    a: { t: 0, ua: [4, 4], fa: [142, 142], th: [0, 0], sh: [0, 0], labd: [16, 16] },
    b: { t: 26, hd: -10, ua: [-14, -14], fa: [120, 120], th: [74, 4], sh: [-24, 0], labd: [34, 30], slabd: [6, 30] } }));
  add('sl_db_hip_thrust', bridge(true, 'hipdb', true));
  add('frog_pump', Object.assign(bridge(false), { target: { glutes: 1 } })); D.frog_pump = Object.assign({}, D.frog_pump, { a: Object.assign({}, D.frog_pump.a, { labd: [46, 46], slabd: [10, 10], th: [110, 110], sh: [20, 20] }), b: Object.assign({}, D.frog_pump.b, { labd: [46, 46], slabd: [10, 10], th: [80, 80], sh: [10, 10] }) });
  // one arm at a time, the dumbbell crossing to the opposite chest (handsZ used to pin both hands at hip width, so it never crossed); seen from the front
  copy('cross_hammer', 'hammer_curl', { handsZ: null, cam: FRONTCAM, alt: true, mocap: null, b: { fabd: [-62, -62], fa: [150, 150] } }); // v4.4: arms take turns, each dumbbell crossing toward the other shoulder
  copy('zottman_curl', 'db_curl', { target: { biceps: 1, forearms: 1 } });
  copy('db_squeeze_press', 'db_bench', { handsZ: 6 });
  add('db_woodchop', Object.assign({}, D.woodchop, { cable: null, hold: 'goblet' }));
  add('hollow_hold', supine({ t: -82, ua: [-112, -112], fa: [-112, -112], th: [102, 102], sh: [102, 102] }, { t: -78, hd: 4, ua: [-116, -116], fa: [-116, -116], th: [106, 106], sh: [106, 106] }, { target: { abdominals: 1 }, ground: ['hip'], cam: SIDECAM, period: 3600 }));

  // v4.0 test: real motion capture (js/mocap.js) drives these. Arms holding a weight still follow the a/b poses, timed by the clip's depth.
  const MOC = { goblet_squat: 'squat', db_goblet_squat: 'squat', db_squat: 'squat', bw_squat: 'squat', back_squat: 'squat', star_jump: 'jack' };
  Object.keys(MOC).forEach((id) => { if (D[id]) D[id] = Object.assign({}, D[id], { mocap: MOC[id] }); });
  // Close relatives borrow a clip's movement but keep their own start and end poses (mocapFit; mocapInv = pose a is the bottom of the rep; mocapEnds = settle exactly into both poses)
  const FIT = { box_goblet_squat: ['squat'], fb_frontsquat: ['squat'], kb_sumo_squat: ['squat', false, ['th', 'sh']], db_sumo_squat: ['squat', false, ['th', 'sh']],
    walking_lunge: ['lunge'],
    // from Anderson Rohr's Fitness and Workout pack
    seated_cable_row: ['row', false, ['t', 'ua', 'fa']],
    cable_fly: ['fly', false, ['t', 'abd']], db_fly: ['fly', false, ['abd']], floor_fly: ['fly', false, ['abd']],
    db_calf_raise: ['calf', false, ['t']], sl_calf_raise: ['calf', false, ['t']], split_squat: ['split'], step_up: ['step'] };
  Object.keys(FIT).forEach((id) => { if (D[id]) D[id] = Object.assign({}, D[id], { mocap: FIT[id][0], mocapFit: FIT[id][2] || true, mocapInv: !!FIT[id][1], mocapEnds: !/^(lunge|step)$/.test(FIT[id][0]), mocapPin: id === 'split_squat' }); });
  if (D.walking_lunge) D.walking_lunge = Object.assign({}, D.walking_lunge, { root: 'ankle1', at: [70, 180], ground: ['ankle0', 'ankle1'] }); // the back foot stays put, the front one steps out
  if (D.step_up) D.step_up = Object.assign({}, D.step_up, { b: Object.assign({}, D.step_up.b, { th: [0, 0], sh: [0, 0] }) }); // both feet finish on the box

  // ---------------- v4.3: new equipment ----------------
  const SEAT = { root: 'hip', at: [96, 140], bench: { x0: 60, x1: 120, top: 152 } };
  // machines: seated, back upright, hands on the seat handles
  add('leg_ext', Object.assign({}, SEAT, { machine: 'legext', cam: [0.2, 0.2, 0.96], target: { quadriceps: 1 },
    a: { t: -6, ua: [-14, -14], fa: [20, 20], th: [88, 88], sh: [6, 6] },
    b: { t: -6, ua: [-14, -14], fa: [20, 20], th: [86, 86], sh: [84, 84] } }));
  add('seated_leg_curl', Object.assign({}, SEAT, { machine: 'legext', cam: [0.2, 0.2, 0.96], target: { hamstrings: 1, calves: 2 },
    a: { t: -6, ua: [-14, -14], fa: [20, 20], th: [86, 86], sh: [84, 84] },
    b: { t: -6, ua: [-14, -14], fa: [20, 20], th: [88, 88], sh: [-34, -34] } }));
  add('machine_chest_press', Object.assign({}, SEAT, { machine: 'chest', hold: 'handle', handsZ: 22, cam: [0.4, 0.15, 0.9], target: { chest: 1, triceps: 2, shoulders: 2 },
    a: { t: -4, ua: [-24, -24], fa: [88, 88], abd: [36, 36], th: [86, 86], sh: [6, 6] },
    b: { t: -4, ua: [84, 84], fa: [88, 88], abd: [8, 8], th: [86, 86], sh: [6, 6] } }));
  add('pec_deck', Object.assign({}, SEAT, { machine: 'pecdeck', hold: 'handle', handsZ: null, cam: FRONTCAM, target: { chest: 1, shoulders: 2 },
    a: { t: -4, ua: [86, 86], fa: [96, 96], abd: [76, 76], fabd: [70, 70], th: [86, 86], sh: [6, 6] },
    b: { t: -4, ua: [86, 86], fa: [92, 92], abd: [14, 14], fabd: [6, 6], th: [86, 86], sh: [6, 6] } }));
  // leg press: reclined in the seat, knees come toward the chest, press the platform away
  add('leg_press', { machine: 'legpress', root: 'hip', at: [104, 140], incline: { x: 100, angle: 40, seat: 152 }, cam: [0.25, 0.2, 0.95], target: { quadriceps: 1, glutes: 1, hamstrings: 2 },
    a: { t: -52, hd: 26, ua: [-10, -10], fa: [40, 40], th: [150, 150], sh: [60, 60] },
    b: { t: -52, hd: 26, ua: [-10, -10], fa: [40, 40], th: [116, 116], sh: [108, 108] } });
  // bands: arms straight out in front, pull the band apart to a T
  add('band_pull_apart', standing({ band: 'hands', cam: FRONTCAM, target: { shoulders: 1, traps: 2, 'middle back': 2 },
    a: { ua: [88, 88], fa: [88, 88], abd: [4, 4] }, b: { ua: [88, 88], fa: [88, 88], abd: [78, 78], fabd: [78, 78] } }));
  copy('band_curl', 'db_curl', { hold: null, band: 'feet', handsZ: 12 });
  copy('band_pushdown', 'rope_pushdown', { hold: null, cable: null });
  copy('band_row', 'seated_cable_row', { hold: null, cable: null, band: 'feet' });
  copy('ez_curl', 'bb_curl', { hold: 'cbar', handsZ: 12 }); // slim bar, no big plates
  copy('ez_skull', 'skullcrusher', { hold: 'cbar', handsZ: 9 });
  copy('trap_dl', 'fb_deadlift', { handsZ: 24, a: { t: 44, th: [70, 70], sh: [-30, -30] } }); // hips lower, chest taller than a straight-bar pull
  copy('smith_squat', 'back_squat', {});
  copy('smith_bench', 'bb_bench', {});
  copy('smith_incline', 'fb_barbellinclinebenchpress', {});
  // captain's chair: held up on the dip bars, knees come up to the chest
  add('captains_knee_raise', Object.assign({}, D.dip, { target: { abdominals: 1, obliques: 2 }, a: Object.assign({}, D.dip.a), b: Object.assign({}, D.dip.a, { th: [100, 96], sh: [6, 4] }) }));
  copy('mb_russian_twist', 'russian_twist', { hold: 'ball', handsZ: 9 });
  copy('wall_ball', 'db_thruster', { hold: 'ball', handsZ: 9 });
  // med ball slam: ball overhead on the toes, then hinge and throw it down hard
  add('mb_slam', standing({ hold: 'ball', handsZ: 9, target: { abdominals: 1, shoulders: 2, lats: 2 },
    a: { t: -6, ua: [174, 174], fa: [176, 176], th: [0, 0], sh: [0, 0], heel: 6 },
    b: { t: 56, hd: -16, ua: [30, 30], fa: [24, 24], th: [62, 62], sh: [-24, -24] } }));

  // ================= v4.9: lifts drawn from their real mechanics ==========
  // Instead of blending two poses, each of these works out the body for every moment: the weight keeps its real path (over the middle of the foot,
  // brushing the legs, straight down the cable), the arms and legs reach for it, and the hips shift so body + weight stay balanced.
  // Heights are above the floor, x is forward of the ankle. 1 unit = 1.05 cm.
  const rd = (a) => (a * Math.PI) / 180, sn = (a) => Math.sin(rd(a)), cs = (a) => Math.cos(rd(a)), mix = (a, b, k) => a + (b - a) * k;
  const mixA = (a, b, k) => a.map((x, i) => mix(x, b[i], k)), sst = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const AX = 100, TRUNK = 45, ARM = 52.85; // ankle's place, hip to shoulder joint, a straight arm
  // a point [x, height] as "out from the chest, up the body" from a shoulder at S with the torso leaning t
  const toHp = (S, t, X, H) => { const dx = X - S[0], dh = H - S[1]; return [dx * cs(t) - dh * sn(t), dx * sn(t) + dh * cs(t)]; };
  const legs = (th, sh, c, c2) => { const k = c2 == null ? c : c2, K = [-38 * sn(sh) * k, 5.5 + 38 * cs(sh) * k]; return { K, H: [K[0] - 40 * sn(th) * c, K[1] + 40 * cs(th) * c] }; };
  // where body + weight balance, forward of the ankle (body part shares from de Leva 1996). load = weight / body weight
  function balance(L, t, hand, load) {
    const T = [sn(t), cs(t)], S = [L.H[0] + TRUNK * T[0], L.H[1] + TRUNK * T[1]];
    const m = 0.435 * (L.H[0] + 26 * T[0]) + 0.069 * (L.H[0] + 64 * T[0]) + 0.098 * (S[0] + (hand[0] - S[0]) * 0.5) + (L.far ? 0.1416 * (L.K[0] + (L.H[0] - L.K[0]) * 0.59) + 0.0433 * L.K[0] * 0.56 + 0.014 * 5 + 0.199 * (L.H[0] + 36 * sn(L.far)) : 0.283 * (L.K[0] + (L.H[0] - L.K[0]) * 0.59) + 0.087 * L.K[0] * 0.56 + 0.028 * 5) + load * hand[0];
    return m / (1 + load);
  }
  const smax = (a, k) => Math.log(a.reduce((m, x) => m + Math.exp(k * x), 0)) / k; // the largest, without a corner
  // How far forward a straight-armed weight must hang to brush the front of the legs at height h
  function legFront(L, h, gap, lane) {
    const ks = Math.max(0, Math.min(1, (h - 5.5) / (L.K[1] - 5.5))), kt = Math.max(0, Math.min(1, (h - L.K[1]) / Math.max(4, L.H[1] - L.K[1])));
    const sl = Math.min(2, Math.hypot(1, (L.K[0] - L.H[0]) / Math.max(4, L.H[1] - L.K[1])));
    const shin = L.K[0] * ks + 3.8 + 2 * ks - 0.6 * Math.max(0, h - L.K[1]), thigh = L.K[0] + (L.H[0] - L.K[0]) * kt + (6 + 3.5 * kt) * sl - 0.6 * Math.max(0, L.K[1] - h);
    return smax([shin + gap, thigh + gap, lane], 0.7);
  }
  // Deadlifts and hinges. u = 0 standing, 1 at the bottom.
  // t: torso lean at the bottom; flex: knee bend at the bottom (or low: the height the hands must reach, and the bend is found); tk/kk: when in the way down the torso / knees move
  function hinge(P) {
    const O = P.open, open = (k) => { if (!O) return [P.labd || 0, P.labd || 0]; const a = mix(O[0], O[1], k); return [a, (Math.asin((78 * sn(O[0]) - 40 * sn(a)) / 38) * 180) / Math.PI]; }, gz = P.gz, reachR = Math.sqrt(ARM * ARM - (gz - 21) * (gz - 21)), aim = P.aim != null ? P.aim : 5, tk = P.tk || [0, 1], kk = P.kk || [0, 1];
    const ease1 = (a, u) => { const x = Math.max(0, Math.min(1, (u - a[0]) / (a[1] - a[0]))); return x * x * (3 - 2 * x) * 0.6 + x * 0.4; };
    const raw = (u, flexB) => {
      const t = mix(P.t0 || 0, P.t, ease1(tk, u)), fl = mix(7, flexB, ease1(kk, u)); const ab = open(ease1(kk, u)), c = cs(ab[0]), c2 = cs(ab[1]); let d = 0, L, S, x = 10, h = 60;
      for (let n = 0; n < 14; n++) {
        L = legs(fl * 0.55 + d, -fl * 0.45 + d, c, c2); S = [L.H[0] + TRUNK * sn(t), L.H[1] + TRUNK * cs(t)]; if (P.far) L.far = P.far(t);
        if (P.free) { const f = P.free(L, S, t, u); x = f[0]; h = f[1]; } else for (let m = 0; m < 6; m++) { x = P.side != null ? mix(P.side0 != null ? P.side0 : P.side, P.side, u) : legFront(L, h, P.gap && P.gap.length ? mix(P.gap[0], P.gap[1], sst(0.05, 0.4, u)) : P.gap || 2.2, P.lane || 6); h = S[1] - Math.sqrt(Math.max(1, reachR * reachR - (x - S[0]) * (x - S[0]))); }
        const e = balance(L, t, P.back ? [S[0] - 9 * cs(t), S[1]] : [x, h], P.load || 0) - aim; d += Math.max(-8, Math.min(8, e / 1.35));
      }
      return { t, th: fl * 0.55 + d, sh: -fl * 0.45 + d, x, h, S, L, ab };
    };
    let flexB = P.flex, tab = null;
    const prep = () => { // even travel: s is the share of the weight's (or shoulders') height covered
      if (P.low != null) { let a = 10, b = 125; for (let n = 0; n < 30; n++) { const m = (a + b) / 2; if (raw(1, m).h > P.low) a = m; else b = m; } flexB = (a + b) / 2; }
      const N = 60, g = (u) => { const r = raw(u, flexB); return P.free ? r.S[1] : r.h; }; tab = []; const h0 = g(0), h1 = g(1); for (let n = 0; n <= N; n++) tab.push(0.6 * (g(n / N) - h0) / (h1 - h0) + 0.4 * n / N); // (part of it by the lean itself: near standing the height hardly changes)
      for (let n = 1; n <= N; n++) tab[n] = Math.max(tab[n], tab[n - 1] + 1e-4);
    };
    const at = (w) => { if (!tab) prep(); const N = tab.length - 1; let n = 0; while (n < N - 1 && tab[n + 1] < w) n++; return raw(Math.max(0, Math.min(1, (n + (w - tab[n]) / (tab[n + 1] - tab[n])) / N)), flexB); };
    const f = (w) => { const r = at(w); return Object.assign({ t: r.t, hd: -(P.hd || 0.2) * r.t, th: [r.th, r.th], sh: [r.sh, r.sh], labd: [r.ab[0], r.ab[0]], slabd: [r.ab[1], r.ab[1]] }, P.back || P.free === 0 || P.noArms ? {} : { hp: toHp(r.S, r.t, r.x, r.h), gz, el: P.el || [-1, -0.2, 0.5] }); };
    f.at = at; return f;
  }
  const set = (ids, o) => ids.split(' ').forEach((id) => { if (D[id]) { const d = Object.assign({}, D[id], o); if (o.path) { d.a = Object.assign({}, d.a, d.path(0, d.a, 0)); d.b = Object.assign({}, d.b, d.path(1, d.b, 0)); delete d.mocap; delete d.view; delete d.mini; } D[id] = d; } });
  const mapPath = (g) => ({ path: (s, o, dir) => g(s, o, dir) }), full = (gz, off) => Math.sqrt(ARM * ARM - (gz - 21) * (gz - 21) - (off || 0) * (off || 0)), up2 = (g) => ({ path: (s, o, dir) => g(1 - s, o, -dir) });
  // [effort, squeeze, lowering, reset] in seconds
  const TP = { press: [1.25, 0.35, 1.8, 0.3], bench: [1.25, 0.35, 1.85, 0.3], pull: [1.2, 0.35, 1.85, 0.4], row: [1.05, 0.4, 1.5, 0.35], dead: [1.5, 0.55, 1.7, 0.6], rdl: [1.35, 0.3, 2.1, 0.25], lat: [1.25, 0.3, 1.85, 0.25], curl: [1.15, 0.35, 1.85, 0.25] };

  // ---- hip hinges: a to b goes down ----
  const HG = { down: true, tempo: TP.rdl };
  set('bb_rdl', Object.assign({}, HG, mapPath(hinge({ t: 72, flex: 30, gz: 22, load: 0.9, kk: [0, 0.75] }))));
  set('db_rdl', Object.assign({}, HG, mapPath(hinge({ t: 72, flex: 30, gz: 17, load: 0.35, gap: [8, 14.5], kk: [0, 0.75] }))));
  set('stiff_leg_dl', Object.assign({}, HG, mapPath(hinge({ t: 80, flex: 14, gz: 22, load: 0.7, kk: [0, 0.6] }))));
  set('db_sldl', Object.assign({}, HG, mapPath(hinge({ t: 80, flex: 14, gz: 17, load: 0.35, gap: [8, 14.5], kk: [0, 0.6] }))));
  // kettlebell from the floor, between feet a little wider than the hips
  set('kb_deadlift', Object.assign({}, HG, { tempo: TP.dead }, mapPath(hinge({ t: 72, low: 21, gz: 3, open: [20, 31], load: 0.35, side: 7, side0: 16, tk: [0, 0.85], kk: [0.1, 1] }))));
  set('sa_kb_deadlift', Object.assign({}, HG, { tempo: TP.dead, hpOne: true }, mapPath(hinge({ t: 72, low: 21, gz: 3, open: [20, 31], load: 0.3, side: 7, side0: 16, tk: [0, 0.85], kk: [0.1, 1] }))));
  if (D.sa_kb_deadlift) [D.sa_kb_deadlift.a, D.sa_kb_deadlift.b].forEach((p) => { p.abd = [0, 20]; }); // the free arm hangs outside the knee
  const GM = (t, flex) => hinge({ t, flex, gz: 21, back: true, load: 0.45, free: (L, S) => S, kk: [0, 0.7], hd: 0.12 });
  set('fb_goodmorning', Object.assign({ down: true, tempo: TP.rdl }, mapPath(GM(68, 26))));
  set('fb_stiffleggedbarbellgoodmorning', Object.assign({ down: true, tempo: TP.rdl }, mapPath(GM(64, 12))));
  set('fb_dumbbellgoodmorning', Object.assign({ down: true, tempo: TP.rdl }, mapPath(hinge({ t: 70, flex: 26, gz: 5, el: [0.15, -1, 0.5], load: 0.2, free: (L, S, t) => [S[0] + 19 * cs(t) - 9 * sn(t), S[1] - 19 * sn(t) - 9 * cs(t)], kk: [0, 0.7], hd: 0.12 }))));
  // one leg: the free leg swings back in one line with the trunk
  { const far = (t) => -t * 0.98, sl = (P) => { const h = hinge(Object.assign({ t: 76, flex: 24, far, kk: [0, 0.7] }, P)); return { path: (s) => { const o = h(s), f = far(o.t) + 5 * (1 - s); o.th = [o.th[0], f]; o.sh = [o.sh[0], f - 9]; return o; } }; };
    set('sl_rdl', Object.assign({}, HG, sl({ gz: 17, load: 0.25, gap: 10 }))); set('sl_kb_deadlift', Object.assign({}, HG, { hpOne: true }, sl({ gz: 12, load: 0.2, gap: 6.5 }))); }
  // ---- pulls from the floor: a to b goes up; the knees open first, then the hips drive through ----
  const DL = { tempo: TP.dead };
  set('fb_deadlift', Object.assign({}, DL, up2(hinge({ t: 64, low: 21.6, gz: 22, load: 1, lane: 7.5, tk: [0, 0.72], kk: [0.18, 1] }))));
  set('fb_sumodeadlift', Object.assign({}, DL, up2(hinge({ t: 53, low: 21.6, gz: 12, open: [29, 40], load: 1, lane: 7, tk: [0, 0.85], kk: [0.05, 1] }))));
  set('trap_dl', Object.assign({}, DL, { noClear: true, handsZ: 30 }, up2(hinge({ t: 48, low: 21.6, gz: 30, load: 1, side: 6, side0: 5, tk: [0, 0.8], kk: [0.1, 1] }))));
  set('db_sumo_dl', Object.assign({}, DL, up2(hinge({ t: 60, low: 22, gz: 3, open: [29, 41], load: 0.4, side: 6, side0: 14.5, tk: [0, 0.85], kk: [0.05, 1] }))));
  // cable pull-through: hands go back between the thighs, and the cable's pull lets the hips sit further back
  { const pt = hinge({ t: 68, flex: 34, gz: 3, open: [21, 27], load: 0.12, aim: 3, kk: [0, 0.8], free: (L, S, t, u) => { const a = mix(17, -26, sst(0.05, 1, u)); return [S[0] + 51 * sn(a), S[1] - 51 * cs(a)]; } }); set('pull_through', Object.assign({}, { tempo: TP.rdl }, up2(pt))); }

  // ---- rows: the stance holds still, the weight goes from hanging over the feet to the body and the elbows drive past the back ----
  // hang/x: where the weight hangs; touch: where it meets the body [out from the chest, up the body from the shoulder]
  function row(P) {
    const st = hinge({ t: P.t, flex: P.flex, gz: P.gz, load: P.load, gap: P.gap, free: (L, S) => { const x = P.x != null ? P.x : 12; return [x, S[1] - Math.sqrt(ARM * ARM - (x - S[0]) * (x - S[0]) - (P.gz - 21) * (P.gz - 21))]; } });
    let B = null;
    return (s) => {
      B = B || st.at(1); const t = P.t - (P.heave == null ? 3 : P.heave) * s, S = [B.L.H[0] + TRUNK * sn(t), B.L.H[1] + TRUNK * cs(t)], a = P.low != null ? [B.x, P.low] : [B.x, B.h];
      const b = [S[0] + P.touch[0] * cs(t) + P.touch[1] * sn(t), S[1] - P.touch[0] * sn(t) + P.touch[1] * cs(t)];
      const k = P.arc ? null : [mix(a[0], b[0], s), mix(a[1], b[1], s)], q = k || P.arc(a, b, s);
      return { t, hd: -0.18 * t, th: [B.th, B.th], sh: [B.sh, B.sh], hp: toHp(S, t, q[0], q[1]), gz: mix(P.gz, P.gz1 != null ? P.gz1 : P.gz, s), el: P.el || [-1, -0.35, 0.55] };
    };
  }
  const RW = { tempo: TP.row };
  set('bb_row', Object.assign({}, RW, { path: row({ t: 64, flex: 34, gz: 24, load: 0.6, x: 12, touch: [13.5, -26] }) }));
  set('rev_bb_row', Object.assign({}, RW, { path: row({ t: 54, flex: 36, gz: 19, load: 0.6, x: 12, touch: [13, -33], el: [-1, -0.6, 0.12] }) }));
  set('db_bo_row', Object.assign({}, RW, { path: row({ t: 64, flex: 34, gz: 23, gz1: 25, load: 0.35, x: 14, touch: [6, -33], el: [-1, -0.6, 0.2] }) }));
  set('kb_bo_row', Object.assign({}, RW, { path: row({ t: 64, flex: 34, gz: 23, gz1: 25, load: 0.35, x: 14, touch: [6, -33], el: [-1, -0.6, 0.2] }) }));
  set('pendlay_row', Object.assign({}, RW, { path: row({ t: 80, flex: 58, gz: 27, load: 0.6, x: 13, low: 21.6, heave: 4, touch: [14, -19], el: [-1, -0.2, 0.75] }) }));
  // Romanian deadlift, then a row at the bottom
  { const h = hinge({ t: 68, flex: 30, gz: 20, load: 0.35, gap: [8, 14.5], kk: [0, 0.75] }), cut = 0.56; let r = null;
    set('db_rdl_row', Object.assign({ tempo: [2.1, 0.35, 2.4, 0.25] }, { path: (s) => {
      if (!r) { const e = h(1), B = h.at(1); r = { e, B, b: [6, -31] }; }
      if (s <= cut) { const x = s / cut; return h(x * x * (3 - 2 * x)); }
      const x = (s - cut) / (1 - cut), k = x * x * (3 - 2 * x); return Object.assign({}, r.e, { hp: mixA(r.e.hp, r.b, k), gz: mix(20, 25, k), el: [-1, mix(-0.2, -0.6, k), mix(0.5, 0.2, k)] }); } })); }

  // ---- overhead presses ----
  // The weight goes straight up over the middle of the foot; the chest and head lean back out of its way and come through under it.
  const sway = (s, a, m, b) => mix(mix(a, m, sst(0, 0.4, s)), b, sst(0.4, 0.95, s));
  const stance = (t, hand, load, fl) => { let d = 0, L; for (let n = 0; n < 8; n++) { L = legs(fl * 0.55 + d, -fl * 0.45 + d, 1); d += (balance(L, t, hand, load) - 5) / 1.35; } return { L, th: fl * 0.55 + d, sh: -fl * 0.45 + d }; };
  set('bb_ohp', { tempo: TP.press, path: (s) => {
    const t = sway(s, -7, -8, 1), hd = sway(s, -7, -10, 1); let S = [2, 128], q = [8, 131], st0;
    for (let n = 0; n < 4; n++) { q = [mix(10.5, 5, sst(0.3, 1, s)), mix(130, 128.3 + full(25, 3), s)]; st0 = stance(t, q, 0.5, 6); S = [st0.L.H[0] + TRUNK * sn(t), st0.L.H[1] + TRUNK * cs(t)]; }
    return { t, hd, th: [st0.th, st0.th], sh: [st0.sh, st0.sh], hp: toHp(S, t, q[0], q[1]), gz: 25, el: mixA([0.75, -1, 0.35], [0.7, -0.6, 0.6], sst(0, 0.7, s)) };
  } });
  // Dumbbells: start beside the shoulders with the elbows low and a little in front, rise in a slight arc and finish over the shoulders
  const arcIn = (s, a, b, w) => mix(a, b, Math.pow(s, 2.4)) + w * Math.sin(Math.PI * s); // hands stay over the elbows while the arms are bent, and come together only near the top
  const DBP = (s) => ({ hp: [mix(8, 3, sst(0, 0.9, s)), mix(6, full(14, 3), s)], gz: arcIn(s, 36, 14, 9), el: mixA([0.6, -1, 0.75], [0.35, -0.6, 1], sst(0, 0.7, s)) });
  const lean = (t0, t1) => (s) => ({ t: sway(s, t0, t0 - 1.5, t1) });
  const stand = (s, o, load) => { const t = o.t || 0, st0 = stance(t, [3 + (o.hp ? o.hp[0] : 0), 150], load, 6); return { th: [st0.th, st0.th], sh: [st0.sh, st0.sh] }; };
  const PR = { tempo: TP.press };
  set('db_shoulder_press', Object.assign({}, PR, { path: (s) => Object.assign(lean(-6, -2)(s), DBP(s)) }));
  set('standing_db_press', Object.assign({}, PR, { path: (s) => { const o = Object.assign(lean(-4, 0)(s), DBP(s)); return Object.assign(o, stand(s, o, 0.3)); } }));
  // one arm: the trunk leans a touch, the free arm hangs (its own a/b angles)
  set('sa_db_press', Object.assign({}, PR, { hpOne: true, path: (s) => { const o = Object.assign(lean(-4, 0)(s), DBP(s)); return Object.assign(o, stand(s, o, 0.2)); } }));
  // Arnold: palms to the face with the elbows in front, open out to the sides, then press
  const ARN = (s) => { const k = sst(0, 0.5, s), h = DBP(s); return { hp: [mix(17, h.hp[0], k), mix(2, h.hp[1], sst(0, 0.55, s))], gz: mix(15, h.gz, k), el: mixA([1, -1, 0.15], h.el, k) }; };
  set('fb_arnolddumbbellpress', Object.assign({}, PR, { path: (s) => Object.assign(lean(-6, -2)(s), ARN(s)) }));
  set('standing_arnold', Object.assign({}, PR, { path: (s) => { const o = Object.assign(lean(-4, 0)(s), ARN(s)); return Object.assign(o, stand(s, o, 0.3)); } }));
  // kettlebell: racked in front of the shoulder with the elbow tucked, spirals out and up
  const KBP = (s) => { const k = sst(0, 0.65, s); return { t: sway(s, -2, -3, 0), hp: [mix(13, 0, sst(0.05, 0.95, s)), mix(1, full(21, 1), s)], gz: arcIn(s, 22, 21, 17), el: mixA([0.5, -1, 0.3], [0.35, -0.6, 1], k) }; };
  set('kb_press kb_bottoms_up', Object.assign({}, PR, { hpOne: true, path: KBP }));

  // ---- bench presses (lying: "out from the chest" is up, "up the body" is toward the head) ----
  // Down in a straight, slightly slanting line to the lower chest; up and back toward the shoulders first, then straight up.
  const bench = (P) => (s, o, dir) => { const j = P.j == null ? 1 : P.j, k = Math.max(0, Math.min(1, s)), back = (dir > 0 ? 0.75 : 0.45) * j; return { hp: [mix(P.touch[0], P.top[0], s), mix(P.touch[1], P.top[1], mix(k, Math.sin(k * Math.PI / 2), back))], gz: P.gz1 != null ? arcIn(s, P.gz, P.gz1, 5) : P.gz, el: P.el }; };
  const BN = { tempo: TP.bench };
  set('bb_bench', Object.assign({}, BN, { path: bench({ touch: [15, -15], top: [full(28, 2), -2], gz: 28, el: [-1, -0.75, 0.85] }) }));
  set('smith_bench', Object.assign({}, BN, { path: bench({ touch: [15, -9], top: [full(28, 9), -9], gz: 28, el: [-1, -0.6, 0.95], j: 0 }) }));
  set('close_grip_bench', Object.assign({}, BN, { path: bench({ touch: [15, -17], top: [full(16, 2), -2], gz: 16, el: [-1, -1.1, 0.25] }) }));
  set('db_bench', Object.assign({}, BN, { path: bench({ touch: [13, -10], top: [full(14, 1), -1], gz: 34, gz1: 14, el: [-1, -0.65, 0.9] }) }));
  set('db_squeeze_press', Object.assign({}, BN, { path: bench({ touch: [19, -12], top: [50, -2], gz: 9, el: [-1, -1, 0.8] }) }));
  // incline: touch the upper chest, finish straight above the shoulder joint
  const inc = (P) => (s) => { const v = [sn(56), cs(56)], a = P.a, b = [P.r * v[0] + (P.dx || 0) * cs(56), P.r * v[1] - (P.dx || 0) * sn(56)]; return { hp: mixA(a, b, s), gz: P.gz1 != null ? arcIn(s, P.gz, P.gz1, 5) : P.gz, el: [-0.8, -0.9, 0.8] }; };
  set('db_incline', Object.assign({}, BN, { path: inc({ a: [14, -3], r: full(14), gz: 34, gz1: 14 }) }));
  set('fb_barbellinclinebenchpress', Object.assign({}, BN, { path: inc({ a: [15, -6], r: full(27), gz: 27 }) }));
  set('smith_incline', Object.assign({}, BN, { path: (s) => { const v = [sn(56), cs(56)], r = mix(0, 40.8, s); return { hp: [15 + r * v[0], -4 + r * v[1]], gz: 27, el: [-0.8, -0.9, 0.8] }; } }));

  // ---- pulldowns: the bar comes straight down under the pulley to the top of the chest; shoulders drop first, elbows drive down ----
  const pd = (P) => (s) => { const t = mix(P.t0, P.t1, sst(0, 0.8, s)), H = P.hip || [0, 0], t1 = P.t1, S = [H[0] + TRUNK * sn(t), H[1] + TRUNK * cs(t)], S1 = [H[0] + TRUNK * sn(t1), H[1] + TRUNK * cs(t1)], b = [S1[0] + P.end[0] * cs(t1) + P.end[1] * sn(t1), S1[1] - P.end[0] * sn(t1) + P.end[1] * cs(t1)];
    const t0 = P.t0, S0 = [H[0] + TRUNK * sn(t0), H[1] + TRUNK * cs(t0)], x0 = P.x0 != null ? P.x0 : b[0], a = [x0, S0[1] + Math.sqrt(Math.max(1, ARM * ARM - (x0 - S0[0]) ** 2 - (P.gz - 21) ** 2))];
    return { t, hd: mix(P.hd || 4, 10, s), hp: toHp(S, t, mix(a[0], b[0], s), mix(a[1], b[1], s)), gz: P.gz, el: mixA(P.el0 || P.el, P.el, s) }; };
  const PDW = { tempo: TP.pull };
  set('wide_pulldown', Object.assign({}, PDW, { path: pd({ t0: -7, t1: -14, end: [15, 3], gz: 36, el: [0.05, -1, 0.75] }) }));
  set('rev_pulldown', Object.assign({}, PDW, { path: pd({ t0: -7, t1: -15, end: [15, 2], gz: 18, el: [0.55, -1, 0.15] }) }));
  set('vbar_pulldown', Object.assign({}, PDW, { path: pd({ t0: -7, t1: -15, end: [17, 0], gz: 5, el: [0.45, -1, 0.45] }) }));
  // kneeling: the pulley hangs above and just in front, instead of half a metre away
  set('kneel_pulldown', Object.assign({}, PDW, { cable: [134, 8], path: (s) => Object.assign(pd({ t0: 2, t1: -10, end: [15, 3], gz: 28, x0: 13, el: [0.1, -1, 0.7] })(s), { th: [0, 0] }) }));

  // ---- pull-ups: the hands stay on the bar, so the body travels. It rises close under the bar and moves back just enough to clear the face. ----
  // hp here is where the bar is from the shoulder: [in front, above]
  const pu = (P) => (s) => { const t = mix(1, P.t, sst(0.05, 0.95, s)), k = sst(0.1, 0.95, s); return { t, hd: mix(-4, -8, s), hp: [mix(1.5, P.end[0], k), mix(full(P.gz, 1.5), P.end[1], s)], gz: P.gz, el: mixA(P.el0 || P.el, P.el, s), th: [mix(6, 14, s), mix(3, 9, s)], sh: [mix(-26, -44, s), mix(-22, -38, s)], ua: null, fa: null, abd: null }; };
  const PU = { tempo: TP.pull };
  set('pullup', Object.assign({}, PU, { gripW: 33, path: pu({ t: -11, end: [14, 9], gz: 33, el: [0.05, -1, 0.8] }) }));
  set('wide_pullup', Object.assign({}, PU, { path: pu({ t: -11, end: [14, 10], gz: 46, el: [0, -1, 1] }) }));
  set('neutral_pullup', Object.assign({}, PU, { path: pu({ t: -12, end: [14.5, 8], gz: 28, el: [0.45, -1, 0.3] }) }));
  set('chinup', Object.assign({}, PU, { path: pu({ t: -13, end: [14.5, 8], gz: 20, el: [0.7, -1, 0.15] }) }));
  { const p = pu({ t: -11, end: [14, 9], gz: 33, el: [0.05, -1, 0.8] }); set('neg_pullup', { gripW: 33, down: true, period: null, tempo: [1.2, 0.5, 4, 0.5], path: (s) => p(1 - s) }); }

  // ---- lateral raises: up and out a little in front of the body (the line the shoulder blade faces), elbows soft and leading ----
  const ray = (e, f) => { const x = sn(e) * sn(f), z = sn(e) * cs(f), y = cs(e); return { a: (Math.atan2(x, y) * 180) / Math.PI, ab: (Math.asin(Math.max(-1, Math.min(1, z))) * 180) / Math.PI }; };
  const latArm = (s, e0, e1) => { const e = mix(e0, e1, s), u = ray(e, 15), f = ray(Math.max(4, e - 5 * s), 15 + 13 * sst(0, 0.3, s)); return [u.a + 4 * (1 - s), f.a + 9 * (1 - s), u.ab, f.ab]; };
  const LT = { tempo: TP.lat };
  set('db_lateral', Object.assign({}, LT, { path: (s) => { const r = latArm(s, 11, 87); return { t: mix(2, 0.5, s), ua: [r[0], r[0]], fa: [r[1], r[1]], abd: [r[2], r[2]], fabd: [r[3], r[3]] }; } }));
  // the cable arm starts across the front of the body
  set('cable_lateral', Object.assign({}, LT, { path: (s) => { const r = latArm(s, 6, 87), k = 1 - sst(0, 0.3, s); return { t: mix(2, 0.5, s), ua: [r[0] + 8 * k, 4], fa: [r[1] + 10 * k, 4], abd: [mix(r[2], -12, k), 6], fabd: [mix(r[3], -18, k), 6] }; } }));
  set('btb_cable_lateral', { tempo: TP.lat });

  // ---- curls: the elbows stay by the ribs and drift forward only at the top ----
  // e0: resting elbow bend; the bar starts against the thighs, dumbbells beside them
  const curl = (P) => (s) => { const u = P.ua0 + (P.ua1 - P.ua0) * sst(0.45, 1, s) - 2 * Math.sin(Math.PI * s), f = mix(P.fa0, P.fa1, s), o = { ua: [u, u], fa: [f, f] }; if (!P.seat) { o.th = [4, 5]; o.sh = [-3, -4]; const t = -1.6 * Math.sin(Math.PI * Math.min(1, s * 1.15)) * (s < 0.87 ? 1 : 0); o.t = (P.t || 0) + t; } return o; };
  const CR = { tempo: TP.curl };
  const cbar = { ua0: 7, ua1: 13, fa0: 20, fa1: 143 }, cdb = { ua0: 1, ua1: 9, fa0: 8, fa1: 142 };
  set('bb_curl', Object.assign({}, CR, { path: curl(cbar) }));
  set('ez_curl reverse_curl cable_curl', Object.assign({}, CR, { path: curl({ ua0: 12, ua1: 15, fa0: 27, fa1: 143 }) })); // closer grip: the hands rest on the front of the thighs
  set('rope_hammer_curl', Object.assign({}, CR, { path: curl({ ua0: 14, ua1: 17, fa0: 34, fa1: 138 }) }));
  set('db_curl hammer_curl zottman_curl band_curl', Object.assign({}, CR, { handsZ: 23, path: curl(cdb) }));
  set('cross_hammer', { tempo: TP.curl }); [D.cross_hammer.a, D.cross_hammer.b].forEach((p) => { p.th = [4, 5]; p.sh = [-3, -4]; });
  set('incline_curl', Object.assign({}, CR, { path: curl({ ua0: -4, ua1: 3, fa0: 2, fa1: 134, seat: true }) }));
  set('conc_curl', { tempo: TP.curl });

  // ---- overhead extension: elbows stay up and in, only the forearms swing down behind the head ----
  const ohx = (s) => { const f = mix(-128, -3, s), E = [mix(4, 3, s), 25.5]; return { hp: [E[0] + 25 * sn(f), E[1] + 25 * cs(f)], gz: 4, el: [0.55, 1, 0.12], hd: mix(5, 0, s) }; };
  set('db_oh_ext', { tempo: [1.15, 0.3, 1.85, 0.3], path: (s, o) => { const st0 = stance(-2, [0, 160], 0.2, 7); return Object.assign(ohx(s), { t: -2, th: [st0.th, st0.th], sh: [st0.sh, st0.sh] }); } });

  // ---- tempo and direction for the rest ----
  set('db_row cs_db_row kb_row seated_cable_row sa_cable_row hk_cable_row tbar_row band_row fb_australianchinup fb_trxrow fb_renegaderow', { tempo: TP.row });
  set('cable_fly db_fly floor_fly low_high_fly pec_deck', { tempo: [1.3, 0.35, 1.95, 0.25] });
  set('pushup knee_pushup incline_pushup pike_pushup dip fb_declinepushup fb_diamondpushup fb_triceppushup fb_loopbandstandingchestpress reverse_lunge curtsy_lunge fb_barbelllunge db_lateral_lunge sl_rdl sl_kb_deadlift db_pullover ab_wheel', { down: true });
  set('kb_swing sa_kb_swing', { period: 1900 });
  set('fb_boxjump fb_1stepboxjump mb_slam', { period: 2600 });
  set('kb_gorilla_row russian_twist mb_russian_twist bicycle_crunch dead_bug woodchop db_woodchop', { period: 3000 }); // side to side: both ways are the effort
  // ---------------- v4.9: equipment where it really stands, and bodies placed on it ----------------
  // put(): changes on top of whatever the exercise already has. The first group only places equipment; the lifts' own paths are not touched.
  const put = (ids, over, a, b) => ids.split(' ').forEach((id) => { const d = D[id]; if (d) D[id] = Object.assign({}, d, over, { a: Object.assign({}, d.a, a), b: Object.assign({}, d.b, b === undefined ? a : b) }); });
  put('db_bench bb_bench close_grip_bench smith_bench db_squeeze_press db_fly skullcrusher ez_skull db_pullover', { bench: { x0: 4, x1: 108, top: 140 } });
  put('db_fly skullcrusher ez_skull db_pullover', { rest: 'b' });
  put('bb_bench close_grip_bench', { rack: { x: 34, z: 50 } });
  put('fb_barbellinclinebenchpress', { rack: { dx: -30, z: 50 } });
  put('back_squat fb_frontsquat', { rack: { dx: 84, z: 52, atA: true, top: -24, foot: 8, hook: -5 } });
  put('smith_squat', { smith: { ahead: 4 } });
  put('smith_bench', { smith: {} });
  put('smith_incline', { smith: {} });
  put('trap_dl', { trap: true });
  put('wide_pulldown rev_pulldown vbar_pulldown', { colX: 178, kneePad: true, bench: { x0: 72, x1: 122, top: 152 } });
  put('db_shoulder_press fb_arnolddumbbellpress seated_rear_delt', { bench: { x0: 68, x1: 122, top: 152 } });
  put('cable_lateral', { cable: [122, 180, -46] });
  put('btb_cable_lateral', { cable: [58, 180, -46], clearSide: -1 });
  put('cable_curl rope_hammer_curl', { cable: [156, 180] });
  // views from which full-size plates and posts don't cover the body
  put('pullup neutral_pullup chinup wide_pullup neg_pullup dead_hang hanging_knee_raise', { cam: [0.88, 0.08, 0.47] });
  put('bb_bench close_grip_bench smith_bench bb_floor_press', { cam: [0.74, 0.5, 0.52] });
  put('fb_barbellinclinebenchpress smith_incline', { cam: [0.78, 0.36, 0.52] });
  put('hip_thrust', { cam: [0.76, 0.4, 0.52] });
  put('bb_row rev_bb_row pendlay_row', { cam: [0.76, 0.24, 0.6] });
  put('fb_goodmorning fb_stiffleggedbarbellgoodmorning', { cam: [0.78, 0.2, 0.6] });
  put('bb_ohp', { cam: [0.86, 0.12, 0.5] });
  put('cable_leg_curl', { handsZ: 11, cable: [158, 180] }); put('cable_kickback_glute', { handsZ: 11, cable: [161, 182] }); // hands on the machine's uprights
  put('kb_press', { bell: 'rack' }); put('kb_bottoms_up', { bell: 'up' }); put('kb_swing sa_kb_swing', { bell: 'swing' });
  // seated and lying machines
  put('leg_ext', { bench: { x0: 72, x1: 126, top: 152 }, grips: true });
  put('seated_leg_curl', { machine: 'legcurl', bench: { x0: 72, x1: 117, top: 152 }, grips: true });
  put('machine_chest_press', { bench: { x0: 72, x1: 124, top: 152 }, handsZ: null }, { ua: null, fa: null, abd: null, hp: [16, -8], gz: 38, el: [-0.6, -0.55, 0.8] }, { ua: null, fa: null, abd: null, hp: [50, -8], gz: 27, el: [-0.6, -0.55, 0.8] });
  put('pec_deck', { bench: { x0: 72, x1: 124, top: 152 } });
  put('leg_press', { grips: true, footPitch: -130, incline: { x: 100, angle: 40, seat: 153 } }, { lp: [36, -30.2] }, { lp: [58.2, -48.8] }); // the feet run in a straight line up the 40 degree rails
  put('seated_cable_row', { footPitch: -70, footPlates: [84, 200], colX: 208 });
  put('dip captains_knee_raise', { at: [100, 58] }, { abd: [4, 4] });
  put('captains_knee_raise', { backPad: true });
  put('back_ext', { at: [110, 98], bench: null, roman: true, footPitch: 88 });
  put('cable_press', { cable: [16, 72, 62] });
  put('cable_crunch', { cable: [156, 4], colX: 200 });
  put('cable_front_raise', { cable: [80, 180], colX: 58 }, { labd: [12, 12] });
  put('oh_cable_ext', { cable: [8, 40] });
  put('woodchop', { cable: [126, 18, -80] });
  // hip thrusts turn on the skin over the lower shoulder blades, at the bench's edge; bridges on the floor
  const onBlade = (y) => { const f = (d) => ({ root: 'blade', at: [60, y], fit: [{ j: 'blade', y, pad: 0 }, d.fit[1]] }); return f; };
  'hip_thrust db_hip_thrust sl_db_hip_thrust'.split(' ').forEach((id) => put(id, Object.assign(onBlade(140)(D[id]), { bench: { at: 'blade', top: 140, w: 44, edge: 3 } }), {}, {}));
  'glute_bridge db_glute_bridge sl_glute_bridge frog_pump'.split(' ').forEach((id) => put(id, onBlade(FL - 1.2)(D[id]), {}, { hd: 14 }));
  // lying on the back or the belly: the skin rests on the mat
  put('db_floor_press bb_floor_press floor_fly dead_bug crunch bicycle_crunch leg_raise flutter_kick fb_situp hollow_hold', { rest: 'b' });
  put('superman prone_y prone_t prone_w', { rest: 'f' });
  put('glute_bridge db_glute_bridge sl_glute_bridge frog_pump', { rest: 'b' });
  put('hip_thrust db_hip_thrust sl_db_hip_thrust', { rest: 'b', restFrom: 0.76 });
  put('bicycle_crunch', {}, { hh: [-4, 0, 18] });
  // boxes and benches the legs share
  put('box_goblet_squat', { box: { at: 'hip', pose: 'b', front: 9 } });
  put('split_squat', { box: { x0: 0, x1: 34, top: 150 } });
  put('step_up', { box: { x0: 121, x1: 166, top: 150 } });
  put('cs_db_row', {}, { th: [4, 4], sh: [-24, -24] });
  put('goblet_squat db_goblet_squat box_goblet_squat', { kneesOut: 30, elbowsIn: 12 });
  put('kb_sumo_squat db_sumo_squat', { handsZ: 7 }, { labd: [30, 30], slabd: [30, 30] }, { labd: [47, 47], slabd: [15, 15] }); put('conc_curl', { noFore: true });
  put('superman', { lift: 6 }); put('prone_y', { lift: 4 }); put('prone_t prone_w', { lift: 2.2 }); put('crunch leg_raise fb_situp', { sag: 4, lift: 1 });
  put('glute_bridge db_glute_bridge sl_glute_bridge frog_pump', { lift: 1.5 }, {}, { hd: 30 });
  put('frog_pump', {}, { abd: [30, 30] });
  put('hip_thrust db_hip_thrust sl_db_hip_thrust', { bench: { at: 'blade', top: 140, w: 44, edge: -1 } });
  put('cable_abduction', {}, { abd: [12, 40] });
  put('leg_ext seated_leg_curl', {}, { abd: [10, 10] });
  put('seated_leg_curl', { bench: { x0: 72, x1: 112, top: 152 } });
  put('db_thruster', { handsZ: 24 }, { ua: [46, 46], fa: [172, 172] }, {});
  put('cable_press', { cable: [16, 40, 62] }); put('cable_lateral', { cable: [142, 180, -46] });
  put('plank side_plank', { fit: [{ j: 'elb0', y: FL - 2.4 }, D.plank.fit[1]] }); if (D.side_plank) D.side_plank.fit = [{ j: 'elb0', y: FL - 2.4 }, { j: 'ankle0', y: FL }];
  put('fb_australianchinup', { at: [110, 101], pullbar: { y: 99, x: 110 }, fit: [{ j: 'mid', y: 101, pad: 0 }, { j: 'ankle1', y: FL }] }); put('fb_trxrow', { at: [110, 101], fit: [{ j: 'mid', y: 101, pad: 0 }, { j: 'ankle1', y: FL }] });
  put('fb_renegaderow', { fit: [{ j: 'hand0', y: FL, pad: 6.4 }, { j: 'ankle1', y: FL }] });
  put('tke', {}, { ua: [6, 6], fa: [12, 12], abd: [14, 14], fabd: [8, 8] });
  put('band_pushdown', { handsZ: 13, band: 'high', bandAt: D.rope_pushdown.cable.slice(0, 2) }); put('tbar_row', { smallPlate: true });
  put('russian_twist mb_russian_twist', {}, { ua: [84, 84], fa: [112, 112] });
  put('clamshell', {}, { abd: [-14, 0] });
  put('fb_boxjump fb_1stepboxjump', {}, { abd: [16, 16] });
  put('sa_kb_swing', {}, { abd: [0, 26] });
  put('hk_cable_row', {}, { ua: [D.hk_cable_row.a.ua[0], -34], fa: [D.hk_cable_row.a.fa[0], 34], abd: [0, 30], fabd: [0, -34] }, { ua: [D.hk_cable_row.b.ua[0], -34], fa: [D.hk_cable_row.b.fa[0], 34], abd: [0, 30], fabd: [0, -34] });

  // ================= v5: knees, feet and balance in the other exercises =================
  const both = (id, over, a, b) => { const d = D[id]; if (d) D[id] = Object.assign({}, d, over, { a: Object.assign({}, d.a, a), b: Object.assign({}, d.b, b === undefined ? a : b) }); };
  const drawn = (ids, over, path) => ids.split(' ').forEach((id) => { if (D[id]) { const d = D[id] = Object.assign({}, D[id], over, { path }); delete d.mocap; d.a = Object.assign({}, d.a, path(0, d.a, 0)); d.b = Object.assign({}, d.b, path(1, d.b, 0)); } });
  // leg angles that put the ankle at A from a hip at H, knee in front (points are [forward of the ankle line, height])
  const legTo = (H, A) => { const dx = A[0] - H[0], dh = H[1] - A[1], l = Math.min(77.9, Math.hypot(dx, dh)), dir = (Math.atan2(dx, dh) * 180) / Math.PI, up = (Math.acos((1600 + l * l - 1444) / (80 * l)) * 180) / Math.PI, th = dir + up, K = [H[0] + 40 * sn(th), H[1] - 40 * cs(th)], e = [K[0], K[1]], q = [H[0] + (dx / Math.hypot(dx, dh)) * l, H[1] - (dh / Math.hypot(dx, dh)) * l]; return [th, (Math.atan2(q[0] - e[0], e[1] - q[1]) * 180) / Math.PI]; };
  const legsAt = (H, A, B) => { const a = legTo(H, A), b = legTo(H, B); return { th: [a[0], b[0]], sh: [a[1], b[1]] }; };
  // arm angles (as written in the poses) turned into a place for the hand from the shoulder
  const armHp = (ua, fa, t) => { const x = 28 * sn(ua) + 25 * sn(fa), h = -28 * cs(ua) - 25 * cs(fa); return [x * cs(t) - h * sn(t), x * sn(t) + h * cs(t)]; };

  // ---- squats: hips go back and down between the knees, the weight stays over the middle of the foot ----
  const SQT = [1.35, 0.35, 1.9, 0.3], sq = (ids, P, over, more) => { const h = hinge(Object.assign({ noArms: true, hd: 0.35, kk: [0, 1], tk: [0, 0.9] }, P)); drawn(ids, Object.assign({ down: true, tempo: SQT, plant: 'a' }, over), (s, o) => Object.assign(h(s), more ? more(s, o) : null)); };
  sq('bw_squat', { t: 36, flex: 122, open: [8, 20], free: (L, S, t, u) => [S[0] + mix(4, 50, u), S[1] - 20] });
  sq('back_squat', { t: 40, flex: 118, open: [10, 22], back: true, load: 0.9, free: (L, S) => S });
  sq('smith_squat', { t: 32, flex: 116, open: [10, 20], back: true, load: 0.9, free: (L, S) => S });
  sq('db_squat', { t: 34, flex: 114, open: [6, 14], load: 0.3, free: (L, S) => [S[0] + 2, S[1] - 52] });
  sq('goblet_squat db_goblet_squat', { t: 22, flex: 122, open: [12, 27], load: 0.2, free: (L, S, t) => [S[0] + 22, S[1] - 8] }, { kneesOut: null });
  sq('box_goblet_squat', { t: 30, flex: 106, open: [12, 24], load: 0.2, free: (L, S, t) => [S[0] + 22, S[1] - 8] }, { kneesOut: null });
  sq('fb_frontsquat', { t: 18, flex: 122, open: [10, 22], load: 0.9, free: (L, S, t) => [S[0] + 13, S[1] + 2] }, {}, () => ({ hp: [12.5, 3], gz: 23, el: [1, -0.15, 0.1] }));
  { const h = hinge({ t: 30, low: 26, gz: 3, open: [30, 47], load: 0.2, side: 8, side0: 17, tk: [0, 0.9], kk: [0, 1] }); drawn('kb_sumo_squat db_sumo_squat', { down: true, tempo: SQT, plant: 'a' }, (s) => h(s)); }

  // ---- one foot behind the other: both knees soft, the back leg reaching the floor ----
  const split = (P) => { let d = 0, L, B = [P.back, P.heel || 8]; for (let n = 0; n < 16; n++) { L = legs(P.flex * 0.55 + d, -P.flex * 0.45 + d, 1); const S = [L.H[0] + TRUNK * sn(P.t), L.H[1] + TRUNK * cs(P.t)]; d += Math.max(-6, Math.min(6, (balance(L, P.t, [S[0] + (P.hand || 0), S[1] - 30], P.load || 0) - P.aim) / 1.35)); } return legsAt(L.H, [0, 5.5], B); };
  const STAG = { sa_cable_row: { t: 12, flex: 34, back: -25, aim: -2 }, face_pull: { t: -4, flex: 24, back: -20, aim: -4 }, cable_press: { t: 10, flex: 32, back: -28, aim: -4 }, cable_fly: { t: 10, flex: 30, back: -25, aim: -4 }, low_high_fly: { t: 4, flex: 26, back: -22, aim: -5 },
    landmine_press: { t: 14, flex: 32, back: -28, aim: -2, hand: 20 }, cable_kickback: { t: 58, flex: 34, back: -26, aim: 0 }, db_kickback: { t: 68, flex: 36, back: -26, aim: 0 }, oh_cable_ext: { t: 22, flex: 38, back: -32, aim: -4 }, cable_rear_delt_fly: { t: 4, flex: 24, back: -20, aim: -5 }, fb_loopbandstandingchestpress: { t: 10, flex: 32, back: -28, aim: -4 } };
  Object.keys(STAG).forEach((id) => both(id, { plant: 'a' }, split(STAG[id])));
  ['landmine_press', 'db_kickback'].forEach((id) => both(id, {}, { t: STAG[id].t }));
  // bent over with the weight hanging: the hips go back until everything balances over the feet
  const bent = (t, flex, load) => { const r = hinge({ t, flex, gz: 21, load, free: (L, S) => [S[0], S[1] - 40] }).at(1); return { t, th: [r.th, r.th], sh: [r.sh, r.sh] }; };
  both('rear_delt_fly', {}, bent(70, 34, 0.12)); both('underhand_rear_delt', {}, bent(70, 34, 0.12));
  // gorilla row: a wide, deep hinge over two bells, one arm at a time
  { const g = bent(80, 34, 0.3); drawn('kb_gorilla_row', { handsZ: null, plant: 'a' }, () => Object.assign({}, g, { labd: [24, 24], slabd: [24, 24] }));
    both('kb_gorilla_row', { path: null, noClear: true }, { ua: [-74, 4], fa: [42, 4], abd: [4, -9], fabd: [-29, -9] }, { ua: [4, -74], fa: [4, 42], abd: [-9, 4], fabd: [-9, -29] }); }
  both('tke', {}, {}, { th: [2, -12], sh: [-4, -46] });
  both('leg_raise', {}, { th: [94, 94], sh: [86, 86] }, { th: [176, 176], sh: [166, 166] });
  both('cable_kickback_glute', {}, { th: [8, 4], sh: [-4, -6] }, { th: [-38, 4], sh: [-54, -6] });

  // ---- step-up: lean over the front foot, drive up through it, the back foot follows onto the box ----
  drawn('step_up', { root: 'ankle0', at: [132, 144.5], tempo: [1.3, 0.35, 1.8, 0.35] }, (s) => {
    const H = [mix(-31, -3, sst(0, 0.6, s)), mix(79, 41.5 + 77.2, s)], B = [mix(-36, -1, sst(0.3, 0.9, s)), mix(9, 41.5, sst(0.05, 0.5, s)) + 6 * Math.sin(Math.PI * sst(0.15, 0.95, s))];
    return Object.assign(legsAt(H, [0, 41.5], B), { t: mix(24, 0, sst(0.15, 1, s)), hd: mix(-8, 0, s) }); });

  // ---- feet that stay put while the hips or the chest move ----
  'hip_thrust db_hip_thrust glute_bridge db_glute_bridge frog_pump'.split(' ').forEach((id) => both(id, { plant: 'b' }, {}));
  'sl_glute_bridge sl_db_hip_thrust'.split(' ').forEach((id) => both(id, { plant: 'b', plantFeet: [1] }, {}));
  // rows hanging under a bar or straps: one straight line from heel to head turns about the heels, and the chest comes to the hands
  { const AH = 6.5, bar = [0, 87], S0 = (f, ax) => [ax - 123 * cs(f), AH + 123 * sn(f)], touch = [14.5, -10], g = 28;
    const f1 = 38.5, a1 = S0(f1, 0), ax = -(a1[0] + touch[0] * sn(f1) - touch[1] * cs(f1)), reachAt = (f) => { const p = S0(f, ax); return Math.hypot(p[0] - bar[0], p[1] - bar[1]); };
    let lo = 5, hi = f1; for (let n = 0; n < 30; n++) { const m = (lo + hi) / 2; if (reachAt(m) > full(g, 0)) lo = m; else hi = m; } const f0 = hi;
    const row2 = (gz) => (s) => { const f = mix(f0, f1, s), t = f - 90, p = S0(f, ax); return { t, hd: 4, th: [90 - f + 1, 90 - f + 1], sh: [90 - f - 1, 90 - f - 1], hp: toHp(p, t, bar[0], bar[1]), gz, el: [-0.6, -0.7, 0.7] }; };
    const up = D.fb_australianchinup && D.fb_australianchinup.a.hp;
    drawn('fb_australianchinup', { root: 'ankle1', at: [110 + ax, 186 - AH], fit: null, ground: null, noClear: true }, row2(28)); drawn('fb_trxrow', { root: 'ankle1', at: [110 + ax, 186 - AH], fit: null, ground: null, noClear: true }, row2(20)); }
  // pike push-up: hands and toes stay, the head comes down in front of the hands
  drawn('pike_pushup', { tempo: [1.25, 0.3, 1.8, 0.3] }, (s) => {
    const A = [-99, 11], P = [mix(-34, -9, s), mix(44, 27, s)], d = [P[0] - A[0], P[1] - A[1]], l = Math.min(122, Math.hypot(d[0], d[1])), x = (77.5 * 77.5 - TRUNK * TRUNK + l * l) / (2 * l), h = Math.sqrt(Math.max(0, 77.5 * 77.5 - x * x)), u = [d[0] / l, d[1] / l], H = [A[0] + u[0] * x - u[1] * h, A[1] + u[1] * x + u[0] * h];
    const t = (Math.atan2(P[0] - H[0], P[1] - H[1]) * 180) / Math.PI, lg = legTo(H, A); return { t, hd: 0, th: [lg[0], lg[0]], sh: [lg[1], lg[1]], hp: toHp(P, t, 0, 3.5), gz: 25, el: [-0.3, -0.5, 1] }; });
  // side plank: the hips sag and lift between a fixed elbow and fixed feet
  both('side_plank', { plant: 'b' }, { t: 90, th: [-90, -90], sh: [-90, -90], labd: [-3, 3] }, { t: 90, th: [-90, -90], sh: [-90, -90], labd: [3, -3] });

  // ---- mountain climber: a still plank, the knees swap in the air ----
  { const f = 20.6, Sx = -2, Hh = [Sx - TRUNK * cs(f), 56.3 - TRUNK * sn(f)], toe = [Hh[0] - 77.4 * cs(f), Hh[1] - 77.4 * sn(f)], foot = (s) => { const k = sst(0, 1, s); return [mix(toe[0], Hh[0] + 1, k), mix(toe[1], 17, k) + 7 * Math.sin(Math.PI * k)]; };
    drawn('mountain_climber', { fit: null, period: 1500 }, (s) => { const H = [Hh[0], Hh[1] + 1.5 * Math.sin(Math.PI * s)], o = legsAt(H, foot(1 - s), foot(s)); return Object.assign(o, { labd: [5, 5], t: 90 - f, hd: 6, ua: [1, 1], fa: [1, 1] }); });
    if (D.mountain_climber) ['a', 'b'].forEach((k) => { delete D.mountain_climber[k].fit; }); 

  // ---- burpee: stand, hands to the floor, feet jump back to a plank, and the same way home ----
    const HX = 44, W = [HX, 3.5], Pl = [HX - 2, 56.3], PH = [Pl[0] - TRUNK * cs(f), Pl[1] - TRUNK * sn(f)], PT = [PH[0] - 77.4 * cs(f), PH[1] - 77.4 * sn(f)];
    const CR = [-1, 34]; // hips in the crouch
    drawn('fb_burpee', { period: 3400, ground: null, fit: null, root: 'ankle0' }, (s) => {
      const k = sst(0, 0.5, s), j = sst(0.5, 0.98, s), hop = Math.sin(Math.PI * j); let H, F, t;
      if (j <= 0) { H = [mix(-3, CR[0], k) - 13 * Math.sin(Math.PI * k), mix(82.8, CR[1], k)]; F = [0, mix(5.5, 12, sst(0.6, 1, k))]; t = mix(0, 60, sst(0, 0.85, k)); }
      else { H = [mix(CR[0], PH[0], j), mix(CR[1], PH[1], j) + 5 * hop]; F = [mix(0, PT[0], j), mix(12, PT[1], j) + 7 * hop]; const v = [Pl[0] - H[0], Pl[1] - H[1]]; t = mix(60, (Math.atan2(v[0], v[1]) * 180) / Math.PI, sst(0, 0.5, j)); }
      const Sh = [H[0] + TRUNK * sn(t), H[1] + TRUNK * cs(t)], a = mix(82, 12, sst(0, 0.85, k)), air = [Sh[0] + 52 * sn(a), Sh[1] - 52 * cs(a)], g = sst(0.55, 1, k), h = [mix(air[0], W[0], g), mix(air[1], W[1], g)], lg = legTo(H, F);
      return { at: [100 + F[0], 186 - F[1]], t, hd: mix(0, 6, j) - 10 * Math.sin(Math.PI * k), heel: 0, th: [lg[0], lg[0]], sh: [lg[1], lg[1]], ua: null, fa: null, hp: toHp(Sh, t, h[0], h[1]), gz: mix(22, 23, k), el: [-1, 0, 0.6] }; });
    if (D.fb_burpee) { delete D.fb_burpee.m; ['a', 'b'].forEach((x) => { delete D.fb_burpee[x].fit; }); } }

  // ---- star jump: a small dip, then the feet leave the floor and land wide ----
  drawn('star_jump', { period: 1300 }, (s) => { const j = sst(0.12, 0.88, s), fl = 26 * (1 - sst(0, 0.22, s)) + 26 * sst(0.8, 1, s) + 4, a = mix(8, 160, sst(0.05, 0.95, s)); return { at: null, t: 2 + fl * 0.12, labd: [mix(2, 19, j), mix(2, 19, j)], th: [fl * 0.52, fl * 0.52], sh: [-fl * 0.48, -fl * 0.48], abd: [a, a], fabd: [a + 6 * Math.sin(Math.PI * s), a + 6 * Math.sin(Math.PI * s)], heel: 9 * Math.pow(Math.sin(Math.PI * j), 0.8) }; });

  // ---- swings: straight arms, the bell on one arc from between the thighs to chest height; the hips throw it ----
  { const bell = (u) => mix(92, -34, u); const mk = (P) => { const h = hinge(Object.assign({ t: 64, t0: -3, flex: 44, open: [20, 30], load: 0.22, tk: [0, 1], kk: [0.05, 0.9], noArms: true, hd: 0.35, free: (L, S, t, u) => { const a = bell(u); return [S[0] + 51 * sn(a), S[1] - 51 * cs(a)]; } }, P));
      return (s) => { const u = 1 - s, o = h(u), a = mix(92, -30, u), r = full(P.gz, 0); o.hp = [r * sn(a - 0) * cs(o.t) + r * cs(a) * sn(o.t), r * sn(a) * sn(o.t) - r * cs(a) * cs(o.t)]; o.gz = P.gz; o.el = [-0.2, -0.3, 1]; return o; }; };
    drawn('kb_swing', { plant: 'b' }, mk({ gz: 3 })); drawn('sa_kb_swing', { plant: 'b', hpOne: true }, mk({ gz: 3 })); }
  // twists sitting back: the weight travels hip to hip across the lap, both arms reaching for it
  const twist = (r) => (s) => { const k = mix(-1, 1, s); return { tw: 40 * k, hc: [34 - 6 * k * k, -11 - 11 * k * k, r * k], ua: [84, 84], fa: [112, 112] }; };
  drawn('russian_twist', {}, twist(24)); drawn('mb_russian_twist', { gripZ: 8 }, twist(24));
  // landmine: the bar turns about its anchor, so the hand rides one arc from the shoulder up and forward
  if (D.landmine_press) { const L0 = split(STAG.landmine_press), t = STAG.landmine_press.t, Lg = legs(L0.th[0], L0.sh[0], 1), Sh = [Lg.H[0] + TRUNK * sn(t), Lg.H[1] + TRUNK * cs(t)], piv = [190, 2], p0 = [Sh[0] + 15, Sh[1] - 3], R0 = Math.hypot(p0[0] - piv[0], p0[1] - piv[1]), a0 = Math.atan2(p0[1] - piv[1], p0[0] - piv[0]);
    let a1 = a0; for (let n = 0; n < 400; n++) { const q = [piv[0] + R0 * Math.cos(a1), piv[1] + R0 * Math.sin(a1)]; if (Math.hypot(q[0] - Sh[0], q[1] - Sh[1]) > full(13, 0)) break; a1 -= 0.002; }
    drawn('landmine_press', { hpOne: true, handsZ: null }, (s) => { const a = mix(a0, a1, s); return Object.assign({ t, hp: toHp(Sh, t, piv[0] + R0 * Math.cos(a), piv[1] + R0 * Math.sin(a)), gz: mix(16, 13, s), el: [0.1, -1, 0.35], abd: [0, 8] }, L0); }); }
  // pushdowns: elbows pinned by the ribs, only the forearms move; the rope spreads at the bottom
  drawn('rope_pushdown bar_pushdown', { tempo: [1.1, 0.35, 1.7, 0.25] }, (s, o) => { const t = 10, u = 2 + 2 * s, f = mix(116, 12, s); return { t, ua: [u, u], hp: armHp(u, f, t), el: [-0.5, -1, 0.35] }; });
  { const p = D.rope_pushdown && D.rope_pushdown.path; if (p) { drawn('rope_pushdown', {}, (s, o) => Object.assign(p(s, o), { gz: mix(5, 13, sst(0.4, 1, s)) })); drawn('bar_pushdown', {}, (s, o) => Object.assign(p(s, o), { gz: 13 })); } }
  // concentration curl: the elbow braced on the inside of the thigh
  drawn('conc_curl', { noClear: true, hpOne: true }, (s) => { const t = 46, E = [2, -27.4], f = mix(10, 142, s), h = [E[0] + 25 * sn(f), E[1] - 25 * cs(f)], q = (v) => [v[0] * cs(t) - v[1] * sn(t), v[0] * sn(t) + v[1] * cs(t)], e = q(E); return { t, hd: -20, th: [84, 84], sh: [4, 4], labd: [30, 26], slabd: [4, 4], hp: q(h), gz: mix(11, 13, s), el: [e[0] / 27, e[1] / 27, -0.32] }; });
  both('conc_curl', {}, { ua: [12, -8], fa: [6, 74], abd: [0, 38], fabd: [0, -30] }, { ua: [12, -8], fa: [150, 74], abd: [0, 38], fabd: [0, -30] }); // the free hand rests on top of its knee
  if (D.zottman_curl) Object.assign(D.zottman_curl, { turnOver: true, tempo: [1.15, 0.7, 2.1, 0.4] }); // up with the palms up, over at the top, down with the palms down
  both('curtsy_lunge', {}, {}, { th: [82, -24], sh: [-4, -82], labd: [0, -17] });
  both('prone_w', {}, {}, { fa: [108, 108], abd: [70, 70] }); // elbows bent to the sides without over-turning the shoulder

  // ================= v5.0: the 25 top picks =================
  // `hips`: hands resting on the hips, elbows out
  const HIPS = { ua: [-22, -22], abd: [40, 40], fa: [40, 40], fabd: [-25, -25] }, two = (x) => [x, x];
  // ---- lying and floor work ----
  add('db_rolling_ext', { root: 'hip', at: [100, FL - 12], mat: [20, 190], hold: 'db', cam: [0.3, 0.35, 0.89], target: { triceps: 1, chest: 2, shoulders: 2 }, rest: 'b', down: true, tempo: [1.3, 0.35, 2.2, 0.7],
    a: { t: -90, ua: two(180), abd: two(2), fa: two(180), fabd: two(2), th: [138, 132], sh: [24, 20] }, m: { ua: two(196), fa: two(284) }, b: { ua: two(226), abd: two(8), fa: two(334), fabd: two(4) } });
  add('sa_kb_floor_press', { root: 'hip', at: [100, FL - 12], mat: [20, 190], hold: 'kb1', bell: 'rack', hpOne: true, cam: HIGHCAM, target: { chest: 1, triceps: 2, shoulders: 2 }, rest: 'b', tempo: TP.bench,
    a: { t: -90, ua: [0, 86], abd: [0, 34], fa: [180, 88], fabd: [0, 20], th: [138, 132], sh: [24, 20] }, b: {}, path: (s) => ({ hp: [mix(20, 52, s), mix(-19, -1, s)], gz: mix(38, 22, s), el: [-1, -0.7, 0.7] }) });
  { const pa = D.pushup.a, pb = D.pushup.b, over = { path: null, mocap: null, mocapFit: null };
    // three stops: the bottom, arms straight, then only the shoulder blades push on
    add('pushup_plus', Object.assign({}, D.pushup, over, { bladesOnly: true, down: false, tempo: [2.2, 1.2, 2.4, 0.3], cam: [0.4, 0.34, 0.85], target: { chest: 1, triceps: 2, shoulders: 2 },
      a: Object.assign({}, pb, { gp: -14, cv: -6 }), m: Object.assign({}, pa, { gp: -12, abd: two(0), cv: -4 }), b: Object.assign({}, pa, { gp: 24, abd: two(0), cv: 12 }) }));
    add('db_handle_pushup', Object.assign({}, D.pushup, over, { hold: 'db', down: true, fit: [{ j: 'hand0', y: FL, pad: 8.2 }, { j: 'ankle1', y: FL }], target: { chest: 1, triceps: 2, shoulders: 2 }, a: Object.assign({ gp: 8 }, pa), b: Object.assign({ gp: -8 }, pb) })); }
  add('mcgill_curlup', supine({ t: -90, hd: 0, cv: -2, ua: two(70), abd: two(46), fa: two(84), fabd: two(-66), th: [136, 92], sh: [22, 90] }, { t: -82, hd: 4, cv: 14, ua: two(70), abd: two(46), fa: two(84), fabd: two(-66), th: [136, 92], sh: [22, 90] },
    { noClear: true, rest: 'b', cam: [0.3, 0.3, 0.9], target: { abdominals: 1, obliques: 2 }, tempo: [0.9, 2.4, 1.2, 0.5] }));
  add('bird_dog', allFours({}, { ua: [0, 90], fa: [0, 90], th: [-90, 0], sh: [-90, -90] }, { mat: [20, 200], target: { abdominals: 1, 'lower back': 1, glutes: 2, shoulders: 2 }, tempo: [1.4, 2.2, 1.4, 0.5], cam: [0.45, 0.3, 0.84] }));
  // ---- on the side ----
  const lieSide = { root: 'hip', at: [100, FL - 12], roll: 90, ground: ['hip', 'elb1', 'hand1'], mat: [10, 196] };
  add('side_lying_abduction', Object.assign({}, lieSide, { cam: [0.3, 0.42, -0.86], target: { abductors: 1, glutes: 1 }, 
    a: { t: -90, ua: [68, -176], fa: [130, -120], abd: [40, 0], fabd: [-25, 0], th: [92, 135], sh: [90, 45], labd: [2, 0], slabd: [2, 0] }, b: { labd: [34, 0], slabd: [34, 0] } }));
  add('side_er', Object.assign({}, lieSide, { hold: 'db1', noClear: true, cam: [0.2, 0.42, -0.88], target: { shoulders: 1, 'middle back': 2 }, tempo: [1.3, 0.5, 2.2, 0.3],
    a: { t: -90, ua: [90, -176], abd: [13, 0], fa: [180, -120], fabd: [-34, 0], th: [135, 135], sh: [45, 45], labd: [0, 0] }, b: { fabd: [40, 0] } }));
  // ---- hanging ----
  add('scap_pullup', { root: 'mid', at: [100, -12], pullbar: { y: -14 }, bladesOnly: true, cam: [-0.72, 0.1, 0.68], target: { traps: 1, lats: 2, 'middle back': 2, forearms: 2 }, tempo: [1, 1, 1.4, 0.5],
    a: { t: 0, ge: 20, gp: 2, hd: -2, ua: two(180), fa: two(180), abd: two(16), th: [6, 2], sh: [-26, -22] }, b: { t: -8, ge: -14, gp: -12, cv: -8, hd: 0, ua: two(180), fa: two(180), abd: two(16), th: [4, 0], sh: [-28, -24] } });
  { const q = D.pullup, legsIn = { th: [15, 2], sh: [-14, -52] }; add('band_pullup', Object.assign({}, q, { band: 'foot', cam: [0.8, 0.06, 0.6], target: { lats: 1, biceps: 2, 'middle back': 2 }, a: Object.assign({}, q.a, legsIn), b: Object.assign({}, q.b, legsIn), path: q.path ? (s, o, dir) => Object.assign(q.path(s, o, dir), legsIn) : null }));
    ['a', 'b'].forEach((k, n) => { const o = { ge: [5, -6], gp: [0, -8], cv: [0, -10] }; Object.keys(o).forEach((x) => { D.band_pullup[k][x] = o[x][n]; }); }); }
  // ---- cables and bands ----
  add('cross_cable_ext', standing({ hold: 'handle', cable: [138, 14, 62], crossed: true, noClear: true, cam: [0.985, 0.1, 0.14], target: { triceps: 1, shoulders: 2 }, tempo: [1.1, 0.5, 1.8, 0.3],
    a: { t: 4, ua: two(24), abd: two(24), fa: two(136), fabd: two(-46) }, b: { t: 4, ua: two(14), abd: two(33), fa: two(20), fabd: two(33) } }));
  add('hk_sa_pulldown', { root: 'knee0', at: [96, FL - 5.5], cable: [150, 6], cableTo: 'hand0', colX: 196, hold: 'handle', handsZ: null, cam: [0.3, 0.1, 0.95], target: { lats: 1, biceps: 2, 'middle back': 2 }, tempo: TP.pull,
    a: { t: 8, tw: 8, ge: [16, 0], ua: [152, 4], fa: [152, 40], abd: [8, 4], fabd: [6, -10], th: [0, 86], sh: [-90, 0] }, m: { t: 5, ua: [92, 4], fa: [146, 40], abd: [16, 4], fabd: [0, -10] }, b: { t: 0, tw: -6, ge: [-8, 0], gp: [-10, 0], ua: [-8, 4], fa: [128, 40], abd: [14, 4], fabd: [4, -10], th: [0, 86], sh: [-90, 0] } });
  add('band_er', standing({ band: 'side', bandAt: [112, 108, -74], hold: null, noClear: true, cam: [0.82, 0.34, 0.46], target: { shoulders: 1, 'middle back': 2 }, tempo: [1.2, 0.6, 2, 0.3],
    a: { ua: [2, 2], abd: [9, 5], fa: [90, 4], fabd: [-46, 4] }, b: { ua: [2, 2], abd: [9, 5], fa: [90, 4], fabd: [44, 4] } }));
  add('spanish_squat', standing({ band: 'knees', bandAt: [178, 136], cam: [0.3, 0.14, 0.94], target: { quadriceps: 1, glutes: 2 }, down: true, tempo: [1.5, 0.5, 1.7, 3],
    a: { t: 0, ua: two(30), fa: two(60), abd: two(6), th: two(6), sh: two(0) }, b: { t: 8, hd: -4, ua: two(84), fa: two(88), abd: two(6), th: two(86), sh: two(2) } }));
  // ---- raises ----
  add('db_scaption', standing({ hold: 'db', cam: [0.72, 0.28, 0.64], target: { shoulders: 1, traps: 2 }, tempo: TP.lat, path: (s) => { const e = mix(9, 90, s), u = ray(e, 32), f = ray(Math.max(5, e - 4 * s), 34); return { ua: two(u.a), fa: two(f.a + 5 * (1 - s)), abd: two(u.ab), fabd: two(f.ab) }; }, a: {}, b: {} }));
  D.db_scaption.a = st({ ua: two(5), fa: two(8), abd: two(8) }); D.db_scaption.b = st({ ua: two(90), fa: two(90), abd: two(58) });
  add('wall_slide', standing({ wall: 'hands', noClear: true, cam: [0.12, 0.16, 0.98], target: { shoulders: 1, traps: 2 }, tempo: [1.6, 0.5, 1.8, 0.4], a: st({ ua: two(90), fa: two(180), abd: two(0) }), b: st({ ua: two(142), fa: two(180), abd: two(0) }),
    path: (s) => { const u = mix(90, 142, s), X = 100 + 29.5, lean = (Math.asin(Math.max(-0.2, Math.min(0.3, (X - 100 - 28 * sn(u)) / (78 + TRUNK)))) * 180) / Math.PI; return { t: lean, hd: -lean, ua: two(u), fa: two(180), th: two(-lean), sh: two(-lean), ge: mix(-3, 8, s), gp: mix(4, 9, s) }; } }));
  add('chin_tuck', standing({ cam: [0.06, 0.06, 1], view: [86, 24, 52, 52], mini: [86, 24, 52, 52], target: { traps: 1 }, tempo: [1.1, 2.4, 1.1, 0.6], a: st({ hb: -2.2, hd: 0 }), b: st({ hb: 2.6, hd: 0 }) }));
  // ---- wrists: seated, forearms along the thighs, only the hands move ----
  { const seat = { root: 'hip', at: [92, 139], bench: { x0: 60, x1: 116, top: 152.5 }, hold: 'db', noClear: true, cam: [0.5, 0.3, 0.81], target: { forearms: 1 } }, P = { t: 40, hd: -14, cv: 12, th: two(85), sh: two(1), hp: null };
    const arm = () => { const t = 40, S = [TRUNK * sn(t), TRUNK * cs(t)]; return { hp: toHp(S, t, 53, 9.5), gz: 12, el: [-0.4, -1, 0.35] }; };
    add('db_wrist_curl', Object.assign({}, seat, { tempo: [1.1, 0.5, 1.9, 0.4], a: Object.assign({}, P, arm(), { wf: -52 }), b: Object.assign({}, P, arm(), { wf: 48 }) }));
    add('db_rev_wrist_curl', Object.assign({}, seat, { tempo: [1.1, 0.5, 2.6, 0.4], a: Object.assign({}, P, arm(), { wf: 54 }), b: Object.assign({}, P, arm(), { wf: -56 }) })); }
  // ---- lower legs ----
  add('tibialis_raise', standing({ wall: 'back', noClear: true, cam: [0.2, 0.04, 0.98], target: { shins: 1 }, tempo: [0.9, 0.5, 1.6, 0.3], a: { t: -1, ua: two(4), fa: two(6), abd: two(13), th: two(11), sh: two(9), fp: 0 }, b: { t: -1, ua: two(4), fa: two(6), abd: two(13), th: two(11), sh: two(9), fp: -28, heel: 1.6 } }));
  add('seated_db_calf_raise', { root: 'hip', at: [92, 142.5], bench: { x0: 60, x1: 116, top: 155.8 }, hold: 'db', noClear: true, cam: [0.4, 0.12, 0.91], target: { calves: 1 }, tempo: [0.9, 0.7, 1.8, 0.3], a: { t: 4, th: two(90), sh: two(0) }, b: { t: 4, th: two(98), sh: two(0) },
    path: (s) => { const t = 5, r = mix(0, 6, s), th = 90 + (Math.asin(r / 40) * 180) / Math.PI, S = [TRUNK * sn(t), TRUNK * cs(t)]; return { t, th: two(th), sh: two(0), hl: r, hp: toHp(S, t, 33, 18 + r * 0.82), gz: 11, el: [-0.7, -1, 0.5] }; } });
  // ---- legs ----
  { const top = 170, h = hinge({ t: 20, flex: 68, gz: 21, noArms: true, free: (L, S) => S, kk: [0, 1] }), hip = (s) => { const o = h.at(s); return o; };
    add('lateral_step_down', { root: 'ankle0', at: [100, top - 5.5], box: { x0: 82, x1: 124, top, z: 18, wide: 32 }, noClear: true, cam: [0.92, 0.12, 0.38], target: { quadriceps: 1, glutes: 2, abductors: 2 }, down: true, tempo: [1.4, 0.4, 2.2, 0.35], a: Object.assign({}, HIPS), b: Object.assign({}, HIPS),
      path: (s) => { const o = hip(s), g = FL - top; return Object.assign(legsAt(o.L.H, [0, 5.5], [mix(8, 13, s), mix(5.5, 6.2 - g, s)]), { t: o.t, hd: -0.3 * o.t }); } }); }
  // v4.10: the Body page: stands exactly like the muscle body (joints measured from models/muscles.glb, see Figure3D.ghost)
  add('body_ghost', standing({ joints: true, period: 4000, a: { t: 0, hd: 0, ua: [0, 0], fa: [12, 12], abd: [14, 14], th: [1, 1], sh: [-2, -2] }, b: { t: 0, hd: 0, ua: [0, 0], fa: [12, 12], abd: [14, 14], th: [1, 1], sh: [-2, -2] } }));
  add('march_in_place', standing({ ground: ['ankle0', 'ankle1'], cam: [0.7, 0.14, 0.7], target: { quadriceps: 1, abdominals: 2, glutes: 2, calves: 2 }, period: 1500, a: { t: 0, ua: [-24, 28], fa: [30, 88], abd: two(10), th: [84, 1], sh: [-4, -1] }, m: { t: 1, ua: two(2), fa: two(58), abd: two(10), th: two(6), sh: two(-6) }, b: { t: 0, ua: [28, -24], fa: [88, 30], abd: two(10), th: [1, 84], sh: [-1, -4] } }));
  add('suitcase_carry', Object.assign({}, D.farmers_walk, { hold: 'db1', cam: [0.86, 0.1, 0.5], target: { obliques: 1, glutes: 2, forearms: 2, traps: 2 } }));
  add('hip_flexor_stretch', { root: 'knee0', at: [96, FL - 5.5], mat: [40, 170], noClear: true, cam: [0.25, 0.14, 0.96], target: { quadriceps: 1, glutes: 2, abdominals: 2 }, tempo: [2, 2.6, 1.8, 0.6],
    a: Object.assign({ t: 3, cv: -6, th: [0, 88], sh: [-90, 0] }, HIPS), b: Object.assign({ t: -2, cv: 8 }, HIPS), path: (s) => { const f = mix(0, 17, s), H = [40 * sn(f), 40 * cs(f)], q = legTo(H, [40, 0]); return { th: [-f, q[0]], sh: [-90, q[1]] }; } });

  // ---- v4.16 Climb Time add-on: these two are not lifts, they only play on the climbing screen ----
  // He stays in the middle and the wall slides down past him. One hand or foot moves at a time, each once per cycle; two cycles make the loop.
  // Heights are measured up from the hips. gr / ft: where the hands and ankles are from the hips [toward the wall, down, side].
  const CL = { H: 44, d: 0.2, hip: [100, 112], wall: 126,
    limbs: [ // when it moves, how high it lands, which side it is on in cycle 1 and cycle 2
      { hand: 0, s0: 0, top: 86, z: [15, 25], dy: [0, 3] }, { foot: 1, s0: 0.24, top: -36, z: [-20, -11], dy: [0, -3] },
      { hand: 1, s0: 0.5, top: 86, z: [-24, -14], dy: [2, -2] }, { foot: 0, s0: 0.74, top: -36, z: [12, 21], dy: [-2, 1] }] };
  const sm5 = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * x * (10 - 15 * x + 6 * x * x); }, par = (n) => ((n % 2) + 2) % 2;
  CL.hold = (l, n) => ({ y: l.top + CL.H * (n + l.s0 + CL.d) + l.dy[par(n)], z: l.z[par(n)] });
  CL.rise = (c) => CL.H * (c - 0.1 * Math.sin(4 * Math.PI * (c - 0.05)) / (2 * Math.PI)); // he pushes up between reaches
  add('boulder_climb', { root: 'hip', at: CL.hip, noClear: true, climb: CL, footPitch: 4, period: 12500, cam: [-0.8, 0.1, 0.6], view: [30, 2, 140, 190], a: { t: 2 },
    still: false, off: 0, at0: 0,
    cycle(ph) {
      if (this.still) this.off = ph - this.at0; else this.at0 = ph - this.off; // paused: he waits on the wall, then carries on from there
      ph = this.at0;
      const c = (((ph % 1) + 1) % 1) * 2, B = CL.rise(c), bz = 4 * Math.sin(2 * Math.PI * (c - 0.1)), gr = [], ft = [];
      for (const l of CL.limbs) {
        const n = Math.floor(c - l.s0), u = (c - l.s0 - n) / CL.d, q = sm5(u), a = CL.hold(l, n - 1), b = CL.hold(l, n), out = u < 1 ? Math.sin(Math.PI * q) : 0;
        const y = a.y + (b.y - a.y) * q - B, z = a.z + (b.z - a.z) * q - bz;
        if (l.hand != null) gr[l.hand] = [21.5 - 8 * out, -y, z]; else ft[l.foot] = [9 - 8 * out, -y, z];
      }
      const w = Math.sin(2 * Math.PI * (c - 0.1));
      return { t: 3 + 2 * Math.cos(4 * Math.PI * c), tw: 7 * w, hd: -14, ua: [150, 150], fa: [170, 170], th: [60, 60], sh: [0, 0], gr, ft, el: [-0.4, 1, 0.6], kn: [0.35, 0.1, 1], wall: [B % (2 * CL.H), bz] };
    } });
  // Finger warm-up: feet stay on the floor; on = he leans his weight onto the board, off = arms down, resting
  add('finger_hang', { root: 'hip', at: [96, 104], noClear: true, board: { x: 118, y: 21 }, footPitch: 0, period: 5000, cam: [-0.62, 0.12, 0.78], view: [46, -6, 100, 198], a: { t: 0 }, on: 1, k: 1, last: 0,
    cycle(ph) {
      const now = performance.now(), dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.k += Math.max(-dt / 0.9, Math.min(dt / 0.9, this.on - this.k));
      const k = sm5(this.k), k2 = sm5((this.k - 0.6) / 0.4), hy = 104 + 5 * k2 + 0.5 * Math.sin(2 * Math.PI * ph), hand = [], ft = [];
      for (const i of [0, 1]) {
        const sg = i ? -1 : 1, S = [0, -45], up = [this.board.x - 6 - 96, this.board.y - 4 - hy], a0 = 8 * Math.PI / 180, d1 = [up[0] - S[0], up[1] - S[1]], a1 = Math.atan2(d1[0], d1[1]), r = 50 + (Math.hypot(d1[0], d1[1]) - 50) * k, a = a0 + (a1 - a0) * k; // the arm swings up in front
        hand[i] = [S[0] + r * Math.sin(a), S[1] + r * Math.cos(a), sg * (25 - 8 * k)]; ft[i] = [-2, FL - 5.5 - hy, sg * 11];
      }
      return { t: 1, hd: -10 * k, at: [96, hy], ua: [90, 90], fa: [90, 90], th: [10, 10], sh: [-10, -10], gr: hand, ft, el: [0.1, 0.6, 0.8], kn: [1, 0, 0.15] };
    } });
})();
