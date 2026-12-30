// Spotter: exercise library, day templates, block scheme, seed data.
// Edit this file to change what the app can pick. Claude keeps it up to date.

// Equipment keys: dumbbell, barbell, kettlebell, cable, bench, pullup, abwheel. Bodyweight needs nothing.
// kind sets rest time and rep targets: big (compound), mid, iso (isolation), core.
// stress: joint load, 1 = some, 2 = high. Sore joints skip 2s, injured joints skip 1s and 2s.
// unit: 'lb' weighted, 'bw' bodyweight reps, 'sec' timed hold.
// reps / repWord: optional fixed rep target and its name (farmer's walk = 40 steps).
// start: first-time suggested weight (lb, per dumbbell / total barbell) or reps.
// fitbod: names Fitbod uses, for importing history.

window.EXERCISES = [
  // ---------- Back ----------
  { id: 'neutral_pullup', name: 'Neutral-grip pull-up', group: 'Back', eq: ['pullup'], kind: 'big', unit: 'bw', start: 5, stress: { shoulder: 1 }, fitbod: ['Neutral Grip Pull Up'] },
  { id: 'pullup', name: 'Pull-up', group: 'Back', eq: ['pullup'], kind: 'big', unit: 'bw', start: 5, stress: { elbow: 1, shoulder: 1 }, fitbod: ['Pull Up'] },
  { id: 'chinup', name: 'Chin-up', group: 'Back', eq: ['pullup'], kind: 'big', unit: 'bw', start: 5, stress: { elbow: 2, shoulder: 1 }, fitbod: ['Chin Up'] },
  { id: 'kneel_pulldown', name: 'Kneeling cable pulldown', group: 'Back', eq: ['cable'], kind: 'mid', unit: 'lb', start: 60, stress: {}, fitbod: ['Kneeling Lat Pulldown', 'Cable Lat Pulldown'] },
  { id: 'db_row', name: 'Dumbbell row', group: 'Back', eq: ['dumbbell', 'bench'], kind: 'big', unit: 'lb', start: 50, stress: { elbow: 1 }, fitbod: ['Dumbbell Row', 'Single Arm Dumbbell Row'] },
  { id: 'cs_db_row', name: 'Chest-supported dumbbell row', group: 'Back', eq: ['dumbbell', 'bench'], kind: 'big', unit: 'lb', start: 40, stress: {}, fitbod: ['Chest Supported Dumbbell Row', 'Incline Dumbbell Row'] },
  { id: 'bb_row', name: 'Barbell bent-over row', group: 'Back', eq: ['barbell'], kind: 'big', unit: 'lb', start: 95, stress: { lowback: 2, elbow: 1 }, fitbod: ['Barbell Bent Over Row', 'Bent Over Barbell Row'] },
  { id: 'db_bo_row', name: 'Dumbbell bent-over row', group: 'Back', eq: ['dumbbell'], kind: 'mid', unit: 'lb', start: 35, stress: { lowback: 1 }, fitbod: ['Dumbbell Bent Over Row'] },
  { id: 'seated_cable_row', name: 'Seated cable row', group: 'Back', eq: ['cable'], kind: 'mid', unit: 'lb', start: 60, stress: {}, fitbod: ['Seated Cable Row', 'Cable Row'] },
  { id: 'sa_cable_row', name: 'Single-arm cable row', group: 'Back', eq: ['cable'], kind: 'mid', unit: 'lb', start: 30, stress: {}, fitbod: ['Single Arm Cable Row'] },
  { id: 'kb_gorilla_row', name: 'Kettlebell gorilla row', group: 'Back', eq: ['kettlebell'], kind: 'mid', unit: 'lb', start: 35, stress: { lowback: 1 }, fitbod: ['Kettlebell Gorilla Row'] },
  { id: 'straight_arm_pd', name: 'Cable straight-arm pulldown', group: 'Back', eq: ['cable'], kind: 'iso', unit: 'lb', start: 30, stress: {}, fitbod: ['Straight Arm Cable Pulldown', 'Cable Straight Arm Pulldown'] },
  { id: 'face_pull', name: 'Cable face pull', group: 'Shoulders', eq: ['cable'], kind: 'iso', unit: 'lb', start: 25, stress: {}, fitbod: ['Face Pull', 'Cable Face Pull'] },
  { id: 'rear_delt_fly', name: 'Dumbbell rear delt fly', group: 'Shoulders', eq: ['dumbbell'], kind: 'iso', unit: 'lb', start: 12.5, stress: {}, fitbod: ['Dumbbell Rear Delt Fly', 'Bent Over Dumbbell Reverse Fly'] },
  { id: 'back_ext', name: 'Back extension', group: 'Core', eq: ['bench'], kind: 'core', unit: 'bw', start: 10, stress: { lowback: 1 }, fitbod: ['Incline Back Extension', 'Back Extension'] },
  // Loaded carry for grip, traps and core. reps = steps (both feet). Arms hang straight, so elbows and knees stay easy.
  { id: 'farmers_walk', name: "Farmer's walk", group: 'Back', eq: ['dumbbell'], kind: 'mid', unit: 'lb', start: 50, reps: 40, repWord: 'steps', stress: {}, fitbod: ["Farmer's Walk", 'Farmers Walk', "Farmer's Carry", 'Farmers Carry', 'Dumbbell Farmers Walk'] },
  { id: 'kb_farmers_walk', name: "Kettlebell farmer's walk", group: 'Back', eq: ['kettlebell'], kind: 'mid', unit: 'lb', start: 44, reps: 40, repWord: 'steps', stress: {}, fitbod: ['Kettlebell Farmers Walk', "Kettlebell Farmer's Walk", 'Kettlebell Farmers Carry'] },

  // ---------- Biceps ----------
  { id: 'hammer_curl', name: 'Hammer curl', group: 'Biceps', eq: ['dumbbell'], kind: 'iso', unit: 'lb', start: 25, stress: {}, fitbod: ['Hammer Curls', 'Hammer Curl', 'Dumbbell Hammer Curl'] },
  { id: 'rope_hammer_curl', name: 'Cable rope hammer curl', group: 'Biceps', eq: ['cable'], kind: 'iso', unit: 'lb', start: 30, stress: {}, fitbod: ['Cable Rope Hammer Curl'] },
  { id: 'db_curl', name: 'Dumbbell curl', group: 'Biceps', eq: ['dumbbell'], kind: 'iso', unit: 'lb', start: 25, stress: { elbow: 1 }, fitbod: ['Dumbbell Bicep Curl', 'Dumbbell Curl'] },
  { id: 'cable_curl', name: 'Cable curl', group: 'Biceps', eq: ['cable'], kind: 'iso', unit: 'lb', start: 30, stress: { elbow: 1 }, fitbod: ['Cable Bicep Curl', 'Cable Curl'] },
  { id: 'incline_curl', name: 'Incline dumbbell curl', group: 'Biceps', eq: ['dumbbell', 'bench'], kind: 'iso', unit: 'lb', start: 20, stress: { elbow: 1, shoulder: 1 }, fitbod: ['Incline Dumbbell Curl'] },
  { id: 'conc_curl', name: 'Concentration curl', group: 'Biceps', eq: ['dumbbell', 'bench'], kind: 'iso', unit: 'lb', start: 20, stress: { elbow: 1 }, fitbod: ['Concentration Curl', 'Dumbbell Concentration Curl'] },
  { id: 'bb_curl', name: 'Barbell curl', group: 'Biceps', eq: ['barbell'], kind: 'iso', unit: 'lb', start: 55, stress: { elbow: 2, wrist: 1 }, fitbod: ['Barbell Curl'] },
  { id: 'reverse_curl', name: 'Reverse curl', group: 'Biceps', eq: ['dumbbell'], kind: 'iso', unit: 'lb', start: 15, stress: { elbow: 2, wrist: 1 }, fitbod: ['Reverse Curl', 'Dumbbell Reverse Curl'] },

  // ---------- Chest ----------
  { id: 'db_bench', name: 'Dumbbell bench press', group: 'Chest', eq: ['dumbbell', 'bench'], kind: 'big', unit: 'lb', start: 45, stress: { shoulder: 1, elbow: 1 }, fitbod: ['Dumbbell Bench Press'] },
  { id: 'db_floor_press', name: 'Dumbbell floor press', group: 'Chest', eq: ['dumbbell'], kind: 'big', unit: 'lb', start: 45, stress: { elbow: 1 }, fitbod: ['Dumbbell Floor Press'] },
  { id: 'bb_floor_press', name: 'Barbell floor press', group: 'Chest', eq: ['barbell'], kind: 'big', unit: 'lb', start: 115, stress: { elbow: 1 }, fitbod: ['Barbell Floor Press'] },
  { id: 'bb_bench', name: 'Barbell bench press', group: 'Chest', eq: ['barbell', 'bench'], kind: 'big', unit: 'lb', start: 115, stress: { shoulder: 2, elbow: 1 }, fitbod: ['Bench Press', 'Barbell Bench Press'] },
  { id: 'db_incline', name: 'Dumbbell incline bench press', group: 'Chest', eq: ['dumbbell', 'bench'], kind: 'big', unit: 'lb', start: 40, stress: { shoulder: 1, elbow: 1 }, fitbod: ['Dumbbell Incline Bench Press', 'Incline Dumbbell Bench Press'] },
  { id: 'cable_press', name: 'Standing cable chest press', group: 'Chest', eq: ['cable'], kind: 'mid', unit: 'lb', start: 30, stress: {}, fitbod: ['Cable Chest Press', 'Standing Cable Chest Press'] },
  { id: 'cable_fly', name: 'Cable fly', group: 'Chest', eq: ['cable'], kind: 'iso', unit: 'lb', start: 20, stress: { shoulder: 1 }, fitbod: ['Cable Crossover Fly', 'Cable Fly', 'Cable Crossover'] },
  { id: 'low_high_fly', name: 'Low-to-high cable fly', group: 'Chest', eq: ['cable'], kind: 'iso', unit: 'lb', start: 15, stress: {}, fitbod: ['Low Cable Fly', 'Low to High Cable Fly'] },
  { id: 'db_fly', name: 'Dumbbell fly', group: 'Chest', eq: ['dumbbell', 'bench'], kind: 'iso', unit: 'lb', start: 20, stress: { shoulder: 2, elbow: 1 }, fitbod: ['Dumbbell Fly'] },
  { id: 'pushup', name: 'Push-up', group: 'Chest', eq: [], kind: 'mid', unit: 'bw', start: 15, stress: { wrist: 1 }, fitbod: ['Push Up'] },

  // ---------- Shoulders ----------
  { id: 'landmine_press', name: 'Landmine press', group: 'Shoulders', eq: ['barbell'], kind: 'mid', unit: 'lb', start: 25, stress: {}, fitbod: ['Landmine Press', 'Single Arm Landmine Press'] },
  { id: 'db_shoulder_press', name: 'Dumbbell shoulder press', group: 'Shoulders', eq: ['dumbbell', 'bench'], kind: 'big', unit: 'lb', start: 40, stress: { shoulder: 1, elbow: 1 }, fitbod: ['Dumbbell Shoulder Press', 'Seated Dumbbell Shoulder Press'] },
  { id: 'kb_press', name: 'Half-kneeling kettlebell press', group: 'Shoulders', eq: ['kettlebell'], kind: 'mid', unit: 'lb', start: 26, stress: { shoulder: 1 }, fitbod: ['Half Kneeling Kettlebell Press', 'Kettlebell Overhead Press'] },
  { id: 'bb_ohp', name: 'Barbell overhead press', group: 'Shoulders', eq: ['barbell'], kind: 'big', unit: 'lb', start: 75, stress: { shoulder: 2, lowback: 1, elbow: 1 }, fitbod: ['Overhead Press', 'Barbell Shoulder Press'] },
  { id: 'db_lateral', name: 'Dumbbell lateral raise', group: 'Shoulders', eq: ['dumbbell'], kind: 'iso', unit: 'lb', start: 15, stress: {}, fitbod: ['Dumbbell Lateral Raise', 'Lateral Raise'] },
  { id: 'cable_lateral', name: 'Cable lateral raise', group: 'Shoulders', eq: ['cable'], kind: 'iso', unit: 'lb', start: 10, stress: {}, fitbod: ['Cable Lateral Raise'] },

  // ---------- Triceps ----------
  { id: 'rope_pushdown', name: 'Cable rope pushdown', group: 'Triceps', eq: ['cable'], kind: 'iso', unit: 'lb', start: 30, stress: { elbow: 1 }, fitbod: ['Cable Rope Tricep Pushdown', 'Rope Tricep Pushdown', 'Tricep Pushdown'] },
  { id: 'bar_pushdown', name: 'Cable bar pushdown', group: 'Triceps', eq: ['cable'], kind: 'iso', unit: 'lb', start: 35, stress: { elbow: 1 }, fitbod: ['Cable Tricep Pushdown', 'Cable Straight Bar Pushdown'] },
  { id: 'cable_kickback', name: 'Single-arm cable kickback', group: 'Triceps', eq: ['cable'], kind: 'iso', unit: 'lb', start: 10, stress: { elbow: 1 }, fitbod: ['Cable Tricep Kickback'] },
  { id: 'oh_cable_ext', name: 'Overhead cable extension', group: 'Triceps', eq: ['cable'], kind: 'iso', unit: 'lb', start: 25, stress: { elbow: 2 }, fitbod: ['Cable Overhead Tricep Extension', 'Overhead Cable Tricep Extension'] },
  { id: 'close_grip_bench', name: 'Close-grip bench press', group: 'Triceps', eq: ['barbell', 'bench'], kind: 'big', unit: 'lb', start: 95, stress: { elbow: 2, wrist: 1 }, fitbod: ['Close Grip Bench Press'] },
  { id: 'skullcrusher', name: 'Dumbbell skullcrusher', group: 'Triceps', eq: ['dumbbell', 'bench'], kind: 'iso', unit: 'lb', start: 15, stress: { elbow: 2 }, fitbod: ['Dumbbell Skullcrusher', 'Skullcrusher', 'Barbell Skullcrusher'] },
  { id: 'dip', name: 'Dip', group: 'Triceps', eq: ['dip'], kind: 'big', unit: 'bw', start: 7, stress: { elbow: 2, shoulder: 2 }, fitbod: ['Dip', 'Tricep Dip', 'Bench Dip'] },

  // ---------- Legs: hinge / glutes / hamstrings ----------
  { id: 'db_rdl', name: 'Dumbbell Romanian deadlift', group: 'Hamstrings', eq: ['dumbbell'], kind: 'big', unit: 'lb', start: 50, stress: { lowback: 1 }, fitbod: ['Dumbbell Romanian Deadlift'] },
  { id: 'bb_rdl', name: 'Barbell Romanian deadlift', group: 'Hamstrings', eq: ['barbell'], kind: 'big', unit: 'lb', start: 135, stress: { lowback: 1 }, fitbod: ['Romanian Deadlift', 'Barbell Romanian Deadlift'] },
  { id: 'stiff_leg_dl', name: 'Stiff-legged deadlift', group: 'Hamstrings', eq: ['barbell'], kind: 'big', unit: 'lb', start: 135, stress: { lowback: 2 }, fitbod: ['Stiff-Legged Deadlift', 'Stiff Leg Deadlift'] },
  { id: 'kb_deadlift', name: 'Kettlebell deadlift', group: 'Hamstrings', eq: ['kettlebell'], kind: 'big', unit: 'lb', start: 53, stress: { lowback: 1 }, fitbod: ['Kettlebell Deadlift'] },
  { id: 'sl_rdl', name: 'Single-leg Romanian deadlift', group: 'Hamstrings', eq: ['dumbbell'], kind: 'mid', unit: 'lb', start: 25, stress: {}, fitbod: ['Single Leg Romanian Deadlift', 'Dumbbell Single Leg Romanian Deadlift'] },
  { id: 'cable_leg_curl', name: 'Standing cable leg curl', group: 'Hamstrings', eq: ['cable'], kind: 'iso', unit: 'lb', start: 15, stress: {}, fitbod: ['Standing Cable Leg Curl', 'Cable Leg Curl'] },
  { id: 'hip_thrust', name: 'Barbell hip thrust', group: 'Glutes', eq: ['barbell', 'bench'], kind: 'big', unit: 'lb', start: 135, stress: {}, fitbod: ['Hip Thrust', 'Barbell Hip Thrust'] },
  { id: 'db_glute_bridge', name: 'Dumbbell glute bridge', group: 'Glutes', eq: ['dumbbell'], kind: 'mid', unit: 'lb', start: 50, stress: {}, fitbod: ['Dumbbell Glute Bridge', 'Glute Bridge'] },
  { id: 'pull_through', name: 'Cable pull-through', group: 'Glutes', eq: ['cable'], kind: 'mid', unit: 'lb', start: 40, stress: {}, fitbod: ['Cable Pull Through'] },
  { id: 'kb_swing', name: 'Kettlebell swing', group: 'Glutes', eq: ['kettlebell'], kind: 'mid', unit: 'lb', start: 35, stress: { lowback: 1 }, fitbod: ['Kettlebell Swing'] },
  { id: 'cable_kickback_glute', name: 'Cable glute kickback', group: 'Glutes', eq: ['cable'], kind: 'iso', unit: 'lb', start: 15, stress: {}, fitbod: ['Cable Glute Kickback', 'Cable Kickback'] },
  { id: 'cable_abduction', name: 'Cable hip abduction', group: 'Glutes', eq: ['cable'], kind: 'iso', unit: 'lb', start: 10, stress: {}, fitbod: ['Cable Hip Abduction'] },

  // ---------- Legs: quads (knee-friendly first) ----------
  { id: 'box_goblet_squat', name: 'Goblet box squat', group: 'Quads', eq: ['kettlebell', 'bench'], kind: 'mid', unit: 'lb', start: 35, stress: { knee: 1 }, fitbod: ['Goblet Box Squat', 'Box Squat'] },
  { id: 'reverse_lunge', name: 'Dumbbell reverse lunge', group: 'Quads', eq: ['dumbbell'], kind: 'mid', unit: 'lb', start: 25, stress: { knee: 1 }, fitbod: ['Dumbbell Reverse Lunge', 'Reverse Lunge'] },
  { id: 'step_up', name: 'Dumbbell step-up', group: 'Quads', eq: ['dumbbell', 'bench'], kind: 'mid', unit: 'lb', start: 20, stress: { knee: 1 }, fitbod: ['Dumbbell Step Up', 'Step Up'] },
  { id: 'kb_sumo_squat', name: 'Kettlebell sumo squat', group: 'Quads', eq: ['kettlebell'], kind: 'mid', unit: 'lb', start: 53, stress: { knee: 1 }, fitbod: ['Kettlebell Sumo Squat'] },
  { id: 'tke', name: 'Cable terminal knee extension', group: 'Quads', eq: ['cable'], kind: 'iso', unit: 'lb', start: 20, stress: {}, fitbod: ['Terminal Knee Extension'] },
  { id: 'goblet_squat', name: 'Goblet squat', group: 'Quads', eq: ['kettlebell'], kind: 'mid', unit: 'lb', start: 35, stress: { knee: 2 }, fitbod: ['Goblet Squat', 'Kettlebell Goblet Squat', 'Dumbbell Goblet Squat'] },
  { id: 'db_squat', name: 'Dumbbell squat', group: 'Quads', eq: ['dumbbell'], kind: 'mid', unit: 'lb', start: 35, stress: { knee: 2 }, fitbod: ['Dumbbell Squat'] },
  { id: 'walking_lunge', name: 'Dumbbell walking lunge', group: 'Quads', eq: ['dumbbell'], kind: 'mid', unit: 'lb', start: 25, stress: { knee: 2 }, fitbod: ['Dumbbell Walking Lunge', 'Walking Lunge'] },
  { id: 'split_squat', name: 'Bulgarian split squat', group: 'Quads', eq: ['dumbbell', 'bench'], kind: 'mid', unit: 'lb', start: 20, stress: { knee: 2 }, fitbod: ['Bulgarian Split Squat', 'Dumbbell Bulgarian Split Squat'] },
  { id: 'back_squat', name: 'Barbell back squat', group: 'Quads', eq: ['barbell'], kind: 'big', unit: 'lb', start: 135, stress: { knee: 2, lowback: 2 }, fitbod: ['Back Squat', 'Barbell Back Squat', 'Barbell Squat'] },

  // ---------- Calves ----------
  { id: 'db_calf_raise', name: 'Standing dumbbell calf raise', group: 'Calves', eq: ['dumbbell'], kind: 'iso', unit: 'lb', start: 50, stress: {}, fitbod: ['Standing Dumbbell Calf Raise', 'Dumbbell Calf Raise'] },
  { id: 'sl_calf_raise', name: 'Single-leg calf raise', group: 'Calves', eq: ['dumbbell'], kind: 'iso', unit: 'lb', start: 25, stress: {}, fitbod: ['Single Leg Calf Raise'] },

  // ---------- Core ----------
  { id: 'ab_wheel', name: 'Ab wheel rollout', group: 'Core', eq: ['abwheel'], kind: 'core', unit: 'bw', start: 10, stress: { lowback: 1, shoulder: 1 }, fitbod: ['Ab Wheel Rollout', 'Ab Roller'] },
  { id: 'cable_crunch', name: 'Kneeling cable crunch', group: 'Core', eq: ['cable'], kind: 'core', unit: 'lb', start: 50, stress: {}, fitbod: ['Cable Crunch', 'Kneeling Cable Crunch'] },
  { id: 'pallof', name: 'Pallof press', group: 'Core', eq: ['cable'], kind: 'core', unit: 'lb', start: 20, stress: {}, fitbod: ['Pallof Press'] },
  { id: 'woodchop', name: 'Cable woodchop', group: 'Core', eq: ['cable'], kind: 'core', unit: 'lb', start: 25, stress: { lowback: 1 }, fitbod: ['Cable Woodchop', 'Cable Wood Chop'] },
  { id: 'hanging_knee_raise', name: 'Hanging knee raise', group: 'Core', eq: ['pullup'], kind: 'core', unit: 'bw', start: 12, stress: { shoulder: 1 }, fitbod: ['Hanging Knee Raise'] },
  { id: 'plank', name: 'Plank', group: 'Core', eq: [], kind: 'core', unit: 'sec', start: 45, stress: {}, fitbod: ['Plank'] },
  { id: 'dead_bug', name: 'Dead bug', group: 'Core', eq: [], kind: 'core', unit: 'bw', start: 12, stress: {}, fitbod: ['Dead Bug'] },
  { id: 'russian_twist', name: 'Russian twist', group: 'Core', eq: ['dumbbell'], kind: 'core', unit: 'lb', start: 25, stress: { lowback: 1 }, fitbod: ['Russian Twist', 'Weighted Russian Twist'] },
  { id: 'bicycle_crunch', name: 'Bicycle crunch', group: 'Core', eq: [], kind: 'core', unit: 'bw', start: 18, stress: {}, fitbod: ['Bicycle Crunch'] },
  { id: 'crunch', name: 'Crunch', group: 'Core', eq: [], kind: 'core', unit: 'bw', start: 25, stress: {}, fitbod: ['Crunches', 'Crunch'] },
];

// Each day is a list of slots. The app fills slots in order until the hour is used.
// Candidates are in order of preference: joint-friendly first. A new 4-week block rotates the pick.
window.DAYS = {
  push: {
    name: 'Chest & triceps',
    slots: [
      { label: 'Main press', ex: ['db_bench', 'bb_floor_press', 'db_floor_press', 'bb_bench'] },
      { label: 'Incline', ex: ['db_incline', 'cable_press', 'pushup'] },
      { label: 'Shoulder press', ex: ['landmine_press', 'db_shoulder_press', 'kb_press', 'bb_ohp'] },
      { label: 'Chest fly', ex: ['low_high_fly', 'cable_fly', 'db_fly'] },
      { label: 'Side delts', ex: ['db_lateral', 'cable_lateral'] },
      { label: 'Triceps', ex: ['rope_pushdown', 'bar_pushdown', 'close_grip_bench', 'dip'] },
      { label: 'Triceps 2', ex: ['cable_kickback', 'oh_cable_ext', 'skullcrusher'] },
      { label: 'Core', core: true, ex: ['pallof', 'cable_crunch', 'dead_bug', 'russian_twist', 'plank'] },
    ],
  },
  pull: {
    name: 'Back & biceps',
    slots: [
      { label: 'Vertical pull', ex: ['neutral_pullup', 'kneel_pulldown', 'pullup', 'chinup'] },
      { label: 'Heavy row', ex: ['db_row', 'cs_db_row', 'bb_row'] },
      { label: 'Row 2', ex: ['seated_cable_row', 'sa_cable_row', 'kb_gorilla_row', 'db_bo_row'] },
      { label: 'Rear delts', ex: ['face_pull', 'rear_delt_fly'] },
      { label: 'Biceps', ex: ['hammer_curl', 'db_curl', 'cable_curl', 'incline_curl', 'bb_curl'] },
      { label: 'Biceps 2', ex: ['rope_hammer_curl', 'conc_curl', 'cable_curl'] },
      { label: 'Lats', ex: ['straight_arm_pd'] },
      { label: 'Carry', ex: ['farmers_walk', 'kb_farmers_walk'] },
      { label: 'Core', core: true, ex: ['hanging_knee_raise', 'ab_wheel', 'woodchop', 'back_ext', 'crunch'] },
    ],
  },
  legs: {
    name: 'Legs',
    slots: [
      { label: 'Hinge', ex: ['bb_rdl', 'db_rdl', 'kb_deadlift', 'stiff_leg_dl'] },
      { label: 'Glutes', ex: ['hip_thrust', 'db_glute_bridge', 'pull_through', 'kb_swing'] },
      { label: 'Quads', ex: ['box_goblet_squat', 'reverse_lunge', 'step_up', 'kb_sumo_squat', 'goblet_squat', 'db_squat', 'walking_lunge', 'split_squat', 'back_squat'] },
      { label: 'Single leg', ex: ['sl_rdl', 'cable_leg_curl'] },
      { label: 'Knee care', ex: ['tke', 'cable_abduction', 'cable_kickback_glute'] },
      { label: 'Calves', ex: ['db_calf_raise', 'sl_calf_raise'] },
      { label: 'Core', core: true, ex: ['ab_wheel', 'pallof', 'bicycle_crunch', 'plank', 'dead_bug'] },
    ],
  },
};

// Four-week block. reps by kind; rir = reps left in the tank; restAdd = extra rest seconds on big lifts.
window.WEEKS = [
  { name: 'Base', sets: 3, reps: { big: 10, mid: 10, iso: 12, core: 15 }, rir: 2, scale: 1.0, restAdd: 0 },
  { name: 'Build', sets: 4, reps: { big: 8, mid: 10, iso: 12, core: 15 }, rir: 2, scale: 1.0, restAdd: 0 },
  { name: 'Strength', sets: 4, reps: { big: 6, mid: 8, iso: 10, core: 15 }, rir: 1, scale: 1.0, restAdd: 30 },
  { name: 'Deload', sets: 2, reps: { big: 8, mid: 10, iso: 12, core: 12 }, rir: 4, scale: 0.85, restAdd: 0 },
];

window.REST = { big: 150, mid: 90, iso: 60, core: 45 };

window.JOINTS = [
  { id: 'elbow', name: 'Elbows' },
  { id: 'knee', name: 'Knees' },
  { id: 'shoulder', name: 'Shoulders' },
  { id: 'wrist', name: 'Wrists' },
  { id: 'lowback', name: 'Lower back' },
  { id: 'neck', name: 'Neck' },
];

window.JOINT_TIPS = {
  elbow: 'Elbow pain from pressing and triceps work usually comes from loading the elbow while it is deeply bent (dips, skullcrushers, close-grip press). Tennis elbow on the outside is more often grip: rows, curls with palms down, heavy dumbbells. Cable work with a rope and neutral grips is usually easiest.',
  knee: 'Knee pain on leg day usually comes from deep knee bend under load and the knee drifting in. Hinges (RDLs, hip thrusts) load the legs with little knee bend. Box squats and reverse lunges let you control depth.',
  shoulder: 'Shoulder pain often comes from pressing with elbows flared wide or from the bottom of deep stretches (flys, dips). Neutral grips, landmine presses and cables are usually easier.',
  wrist: 'Wrist pain often comes from bent-back wrists under load (push-ups, straight-bar curls). Dumbbells, neutral grips or fists usually help.',
  neck: 'Neck pain in the gym often comes from shrugging up under load, pulling on the head in crunches, or poking the chin forward on pull-ups and rows. Keep the head in line with the back. Pain that runs down an arm, or numbness, is one for a doctor.',
  lowback: 'Lower back pain usually comes from bent-over positions and heavy hinges. Chest-supported rows and cables take the back out of it.',
};

window.EQUIPMENT = [
  // v4.3: grouped, each with its own icon (ICONS.eq in app.js). The first 7 are the originals.
  { id: 'dumbbell', name: 'Dumbbells', grp: 'Free weights' },
  { id: 'kettlebell', name: 'Kettlebells', grp: 'Free weights' },
  { id: 'medball', name: 'Medicine ball', grp: 'Free weights' },
  { id: 'barbell', name: 'Barbell & rack', grp: 'Bars & racks' },
  { id: 'ezbar', name: 'EZ curl bar', grp: 'Bars & racks' },
  { id: 'trapbar', name: 'Trap bar', grp: 'Bars & racks' },
  { id: 'smith', name: 'Smith machine', grp: 'Bars & racks' },
  { id: 'bench', name: 'Bench', grp: 'Bars & racks' },
  { id: 'cable', name: 'Cable machine', grp: 'Machines' },
  { id: 'legpress', name: 'Leg press', grp: 'Machines' },
  { id: 'legmachine', name: 'Leg extension & curl', grp: 'Machines' },
  { id: 'chestmachine', name: 'Chest press & pec deck', grp: 'Machines' },
  { id: 'pullup', name: 'Pull-up bar', grp: 'Bodyweight & extras' },
  { id: 'dip', name: 'Dip station', grp: 'Bodyweight & extras' },
  { id: 'trx', name: 'Suspension straps', grp: 'Bodyweight & extras' },
  { id: 'band', name: 'Resistance bands', grp: 'Bodyweight & extras' },
  { id: 'box', name: 'Plyo box', grp: 'Bodyweight & extras' },
  { id: 'abwheel', name: 'Ab wheel', grp: 'Bodyweight & extras' },
];

window.KETTLEBELLS = [10, 15, 18, 20, 25, 26, 30, 35, 40, 44, 45, 50, 53, 55, 60, 62, 70, 80];

// ---------- Home and extra exercises (dumbbells + bodyweight) ----------
window.EXERCISES.push(
  { id: 'glute_bridge', name: 'Glute bridge', group: 'Glutes', eq: [], kind: 'mid', unit: 'bw', start: 15, stress: {}, fitbod: ['Glute Bridge'] },
  { id: 'sl_glute_bridge', name: 'Single-leg glute bridge', group: 'Glutes', eq: [], kind: 'mid', unit: 'bw', start: 10, stress: {}, fitbod: ['Single Leg Glute Bridge'] },
  { id: 'db_hip_thrust', name: 'Dumbbell hip thrust', group: 'Glutes', eq: ['dumbbell'], kind: 'mid', unit: 'lb', start: 12, stress: {}, fitbod: ['Dumbbell Hip Thrust'] },
  { id: 'donkey_kick', name: 'Donkey kick', group: 'Glutes', eq: [], kind: 'iso', unit: 'bw', start: 15, stress: {}, fitbod: ['Donkey Kick', 'Glute Kickback'] },
  { id: 'fire_hydrant', name: 'Fire hydrant', group: 'Glutes', eq: [], kind: 'iso', unit: 'bw', start: 15, stress: {}, fitbod: ['Fire Hydrant'] },
  { id: 'clamshell', name: 'Clamshell', group: 'Glutes', eq: [], kind: 'iso', unit: 'bw', start: 20, stress: {}, fitbod: ['Clamshell'] },
  { id: 'bw_squat', name: 'Bodyweight squat', group: 'Quads', eq: [], kind: 'mid', unit: 'bw', start: 15, stress: { knee: 1 }, fitbod: ['Bodyweight Squat', 'Air Squat'] },
  { id: 'db_sumo_squat', name: 'Dumbbell sumo squat', group: 'Quads', eq: ['dumbbell'], kind: 'mid', unit: 'lb', start: 12, stress: { knee: 1 }, fitbod: ['Dumbbell Sumo Squat', 'Plie Dumbbell Squat'] },
  { id: 'db_goblet_squat', name: 'Dumbbell goblet squat', group: 'Quads', eq: ['dumbbell'], kind: 'mid', unit: 'lb', start: 12, stress: { knee: 2 }, fitbod: ['Dumbbell Goblet Squat'] },
  { id: 'curtsy_lunge', name: 'Curtsy lunge', group: 'Glutes', eq: [], kind: 'mid', unit: 'bw', start: 10, stress: { knee: 2 }, fitbod: ['Curtsy Lunge'] },
  { id: 'standing_db_press', name: 'Standing dumbbell press', group: 'Shoulders', eq: ['dumbbell'], kind: 'mid', unit: 'lb', start: 12, stress: { shoulder: 1, elbow: 1 }, fitbod: ['Standing Dumbbell Press'] },
  { id: 'db_front_raise', name: 'Dumbbell front raise', group: 'Shoulders', eq: ['dumbbell'], kind: 'iso', unit: 'lb', start: 5, stress: {}, fitbod: ['Dumbbell Front Raise'] },
  { id: 'db_kickback', name: 'Dumbbell triceps kickback', group: 'Triceps', eq: ['dumbbell'], kind: 'iso', unit: 'lb', start: 5, stress: { elbow: 1 }, fitbod: ['Dumbbell Tricep Kickback', 'Tricep Dumbbell Kickback'] },
  { id: 'db_oh_ext', name: 'Overhead dumbbell extension', group: 'Triceps', eq: ['dumbbell'], kind: 'iso', unit: 'lb', start: 12, stress: { elbow: 2 }, fitbod: ['Dumbbell Overhead Tricep Extension'] },
  { id: 'floor_fly', name: 'Floor dumbbell fly', group: 'Chest', eq: ['dumbbell'], kind: 'iso', unit: 'lb', start: 12, stress: { shoulder: 1 }, fitbod: ['Floor Fly'] },
  { id: 'knee_pushup', name: 'Knee push-up', group: 'Chest', eq: [], kind: 'mid', unit: 'bw', start: 10, stress: { wrist: 1 }, fitbod: ['Knee Push Up'] },
  { id: 'incline_pushup', name: 'Incline push-up', group: 'Chest', eq: [], kind: 'mid', unit: 'bw', start: 10, stress: { wrist: 1 }, fitbod: ['Incline Push Up'] },
  { id: 'pike_pushup', name: 'Pike push-up', group: 'Shoulders', eq: [], kind: 'mid', unit: 'bw', start: 8, stress: { shoulder: 1, wrist: 1 }, fitbod: ['Pike Push Up'] },
  { id: 'superman', name: 'Superman', group: 'Back', eq: [], kind: 'core', unit: 'bw', start: 12, stress: {}, fitbod: ['Superman'] },
  { id: 'mountain_climber', name: 'Mountain climber', group: 'Core', eq: [], kind: 'core', unit: 'sec', start: 30, stress: { wrist: 1 }, fitbod: ['Mountain Climber'] },
  { id: 'leg_raise', name: 'Lying leg raise', group: 'Core', eq: [], kind: 'core', unit: 'bw', start: 12, stress: { lowback: 1 }, fitbod: ['Lying Leg Raise', 'Leg Raise'] },
  { id: 'side_plank', name: 'Side plank', group: 'Core', eq: [], kind: 'core', unit: 'sec', start: 30, stress: { shoulder: 1 }, fitbod: ['Side Plank'] },
  { id: 'flutter_kick', name: 'Flutter kicks', group: 'Core', eq: [], kind: 'core', unit: 'sec', start: 30, stress: {}, fitbod: ['Flutter Kicks'] },
  { id: 'star_jump', name: 'Star jump', group: 'Cardio', eq: [], kind: 'core', unit: 'sec', start: 30, stress: { knee: 2 }, fitbod: ['Jumping Jacks', 'Star Jump'] },
  { id: 'db_thruster', name: 'Dumbbell thruster', group: 'Quads', eq: ['dumbbell'], kind: 'mid', unit: 'lb', start: 12, stress: { knee: 1, shoulder: 1 }, fitbod: ['Dumbbell Thruster'] }
);

// More day templates. Equipment and joint rules filter these, so they work at the gym or at home.
Object.assign(window.DAYS, {
  upper: { name: 'Upper body', slots: [
    { label: 'Press', ex: ['db_bench', 'db_floor_press', 'pushup', 'knee_pushup', 'incline_pushup'] },
    { label: 'Row', ex: ['db_row', 'seated_cable_row', 'db_bo_row'] },
    { label: 'Shoulders', ex: ['landmine_press', 'standing_db_press', 'db_shoulder_press', 'pike_pushup'] },
    { label: 'Vertical pull', ex: ['neutral_pullup', 'kneel_pulldown', 'superman'] },
    { label: 'Side delts', ex: ['db_lateral', 'cable_lateral'] },
    { label: 'Biceps', ex: ['hammer_curl', 'db_curl'] },
    { label: 'Triceps', ex: ['rope_pushdown', 'db_kickback', 'db_oh_ext'] },
    { label: 'Core', core: true, ex: ['dead_bug', 'plank', 'pallof', 'side_plank'] },
  ] },
  lower: { name: 'Lower body', slots: [
    { label: 'Hinge', ex: ['bb_rdl', 'db_rdl', 'kb_deadlift'] },
    { label: 'Glutes', ex: ['hip_thrust', 'db_hip_thrust', 'glute_bridge'] },
    { label: 'Squat', ex: ['box_goblet_squat', 'db_sumo_squat', 'bw_squat', 'goblet_squat', 'db_goblet_squat'] },
    { label: 'Lunge', ex: ['reverse_lunge', 'step_up', 'split_squat', 'curtsy_lunge'] },
    { label: 'Hamstrings', ex: ['sl_rdl', 'cable_leg_curl', 'sl_glute_bridge'] },
    { label: 'Calves', ex: ['db_calf_raise', 'sl_calf_raise'] },
    { label: 'Core', core: true, ex: ['leg_raise', 'ab_wheel', 'plank', 'dead_bug'] },
  ] },
  full: { name: 'Full body', slots: [
    { label: 'Squat', ex: ['box_goblet_squat', 'db_sumo_squat', 'bw_squat', 'goblet_squat'] },
    { label: 'Press', ex: ['db_bench', 'db_floor_press', 'pushup', 'knee_pushup'] },
    { label: 'Hinge', ex: ['db_rdl', 'bb_rdl'] },
    { label: 'Row', ex: ['db_row', 'db_bo_row', 'seated_cable_row'] },
    { label: 'Glutes', ex: ['hip_thrust', 'db_hip_thrust', 'glute_bridge'] },
    { label: 'Shoulders', ex: ['db_lateral', 'standing_db_press'] },
    { label: 'Core', core: true, ex: ['plank', 'dead_bug', 'bicycle_crunch'] },
  ] },
  glutes: { name: 'Glutes & legs', slots: [
    { label: 'Glutes', ex: ['db_hip_thrust', 'hip_thrust', 'glute_bridge'] },
    { label: 'Hinge', ex: ['db_rdl', 'sl_rdl'] },
    { label: 'Squat', ex: ['db_sumo_squat', 'bw_squat', 'db_goblet_squat', 'box_goblet_squat'] },
    { label: 'Lunge', ex: ['reverse_lunge', 'curtsy_lunge', 'split_squat', 'step_up'] },
    { label: 'Single leg glutes', ex: ['sl_glute_bridge', 'sl_rdl'] },
    { label: 'Glute burnout', ex: ['donkey_kick', 'fire_hydrant', 'clamshell'] },
    { label: 'Calves', ex: ['db_calf_raise', 'sl_calf_raise'] },
    { label: 'Core', core: true, ex: ['leg_raise', 'flutter_kick', 'plank', 'dead_bug'] },
  ] },
  upper_core: { name: 'Upper body & core', slots: [
    { label: 'Press', ex: ['knee_pushup', 'incline_pushup', 'pushup', 'db_floor_press'] },
    { label: 'Row', ex: ['db_bo_row', 'db_row'] },
    { label: 'Shoulders', ex: ['standing_db_press', 'pike_pushup'] },
    { label: 'Side delts', ex: ['db_lateral', 'db_front_raise'] },
    { label: 'Back delts', ex: ['rear_delt_fly', 'superman'] },
    { label: 'Arms', ex: ['db_curl', 'hammer_curl'] },
    { label: 'Triceps', ex: ['db_kickback', 'db_oh_ext'] },
    { label: 'Core', core: true, ex: ['dead_bug', 'side_plank', 'bicycle_crunch', 'russian_twist'] },
  ] },
  circuit: { name: 'Full-body circuit', circuit: true, slots: [
    { label: 'Squat press', ex: ['db_thruster', 'bw_squat'] },
    { label: 'Cardio', ex: ['mountain_climber', 'star_jump'] },
    { label: 'Lunge', ex: ['reverse_lunge', 'curtsy_lunge'] },
    { label: 'Push', ex: ['knee_pushup', 'pushup', 'incline_pushup'] },
    { label: 'Row', ex: ['db_bo_row'] },
    { label: 'Glutes', ex: ['glute_bridge', 'db_hip_thrust'] },
    { label: 'Core', core: true, ex: ['flutter_kick', 'plank', 'bicycle_crunch'] },
  ] },
});

// Workout splits to pick in setup. order = the rotation.
window.SPLITS = {
  ppl: { name: 'Chest & triceps, back & biceps, legs', order: ['push', 'pull', 'legs'], why: 'Best for 4–6 days a week. Each muscle gets its own day.' },
  ul: { name: 'Upper body, lower body', order: ['upper', 'lower'], why: 'Best for 4 days a week.' },
  full: { name: 'Full body, 2–3 days a week', order: ['full'], why: 'Every workout hits your whole body, so a missed day never skips a muscle. Best if you only train 2–3 days a week.' },
  glute: { name: 'Glutes & legs focus', order: ['glutes', 'upper_core', 'glutes', 'circuit'], why: 'Glutes twice per rotation, plus an upper body day and a circuit.' },
};

// Goals change reps and rest. tone = more reps, short rests.
window.GOALS = {
  strength: { name: 'Get stronger', reps: null, restScale: 1 },
  tone: { name: 'Tone and lose weight', reps: { big: 12, mid: 12, iso: 15, core: 20 }, restScale: 0.4, repCap: 20 },
};

// ---------- v4.0: bigger library (shoulders, back, hamstrings; plus home dumbbell moves) ----------
// Ids starting fb_ match lifts already imported from Fitbod history, so that history lines up with them.
window.EXERCISES.push(
  // Shoulders
  { id: 'fb_arnolddumbbellpress', name: 'Arnold press', group: 'Shoulders', eq: ['dumbbell', 'bench'], kind: 'mid', unit: 'lb', start: 25, stress: { shoulder: 1 }, fitbod: ['Arnold Dumbbell Press', 'Arnold Press', 'Seated Arnold Press'] },
  { id: 'standing_arnold', name: 'Standing Arnold press', group: 'Shoulders', eq: ['dumbbell'], kind: 'mid', unit: 'lb', start: 20, stress: { shoulder: 1 }, fitbod: ['Standing Arnold Press'] },
  { id: 'sa_db_press', name: 'Single-arm dumbbell press', group: 'Shoulders', eq: ['dumbbell'], kind: 'mid', unit: 'lb', start: 25, side: 'arm', stress: { shoulder: 1 }, fitbod: ['Standing Single Arm Dumbbell Shoulder Press', 'Single Arm Overhead Press', 'Dumbbell Seated Single Arm Shoulder Press'] },
  { id: 'seated_rear_delt', name: 'Seated rear delt raise', group: 'Shoulders', eq: ['dumbbell', 'bench'], kind: 'iso', unit: 'lb', start: 10, stress: {}, fitbod: ['Seated Dumbbell Rear Delt Raise', 'Dumbbell Rear Delt Raise'] },
  { id: 'underhand_rear_delt', name: 'Underhand rear delt raise', group: 'Shoulders', eq: ['dumbbell'], kind: 'iso', unit: 'lb', start: 10, stress: {}, fitbod: ['Underhand Rear Delt Raise'] },
  { id: 'cable_rear_delt_fly', name: 'Cable reverse fly', group: 'Shoulders', eq: ['cable'], kind: 'iso', unit: 'lb', start: 15, stress: {}, fitbod: ['Cable Rear Delt Fly', 'Cable Reverse Fly'] },
  { id: 'cable_front_raise', name: 'Cable front raise', group: 'Shoulders', eq: ['cable'], kind: 'iso', unit: 'lb', start: 20, stress: {}, fitbod: ['Cable Front Raise'] },
  { id: 'lat_to_front', name: 'Lateral-to-front raise', group: 'Shoulders', eq: ['dumbbell'], kind: 'iso', unit: 'lb', start: 8, stress: { shoulder: 1 }, fitbod: ['Dumbbell Lateral Raise To Front Raise', 'Side Laterals to Front Raise'] },
  { id: 'btb_cable_lateral', name: 'Behind-the-back cable lateral raise', group: 'Shoulders', eq: ['cable'], kind: 'iso', unit: 'lb', start: 10, side: 'arm', stress: {}, fitbod: ['Behind the Back Cable Lateral Raise'] },
  { id: 'kb_bottoms_up', name: 'Bottoms-up kettlebell press', group: 'Shoulders', eq: ['kettlebell'], kind: 'mid', unit: 'lb', start: 18, side: 'arm', stress: { wrist: 1 }, fitbod: ['Single Arm Bottoms-up Kettlebell Press'] },
  { id: 'prone_y', name: "Prone Y's", group: 'Shoulders', eq: [], kind: 'iso', unit: 'bw', start: 12, stress: {}, fitbod: ["Prone Y's"] },
  { id: 'prone_t', name: "Prone T's", group: 'Shoulders', eq: [], kind: 'iso', unit: 'bw', start: 12, stress: {}, fitbod: ["Prone T's"] },
  { id: 'prone_w', name: "Prone W's", group: 'Shoulders', eq: [], kind: 'iso', unit: 'bw', start: 12, stress: {}, fitbod: ["Prone W's"] },
  // Back
  { id: 'fb_australianchinup', name: 'Inverted row (supine row)', group: 'Back', eq: ['barbell'], kind: 'big', unit: 'bw', start: 8, stress: {}, fitbod: ['Australian Chin Up', 'Inverted Row', 'Supine Row', 'Barbell Inverted Row'] },
  { id: 'kb_row', name: 'Kettlebell row', group: 'Back', eq: ['kettlebell', 'bench'], kind: 'mid', unit: 'lb', start: 35, side: 'arm', stress: { elbow: 1 }, fitbod: ['Kettlebell Row', 'Single Arm Kettlebell Row'] },
  { id: 'kb_bo_row', name: 'Kettlebell bent-over row', group: 'Back', eq: ['kettlebell'], kind: 'mid', unit: 'lb', start: 26, stress: { lowback: 1 }, fitbod: ['Kettlebell Alternating Row', 'Kettlebell Bent Over Row'] },
  { id: 'fb_renegaderow', name: 'Renegade row', group: 'Back', eq: ['dumbbell'], kind: 'mid', unit: 'lb', start: 20, side: 'arm', stress: { wrist: 1 }, fitbod: ['Renegade Row'] },
  { id: 'rev_bb_row', name: 'Reverse-grip barbell row', group: 'Back', eq: ['barbell'], kind: 'big', unit: 'lb', start: 85, stress: { lowback: 2, elbow: 1 }, fitbod: ['Reverse Grip Barbell Bent Over Row', 'Underhand Barbell Row'] },
  { id: 'pendlay_row', name: 'Pendlay row', group: 'Back', eq: ['barbell'], kind: 'big', unit: 'lb', start: 95, stress: { lowback: 2 }, fitbod: ['Pendlay Row'] },
  { id: 'tbar_row', name: 'T-bar row (landmine)', group: 'Back', eq: ['barbell'], kind: 'big', unit: 'lb', start: 45, stress: { lowback: 1 }, fitbod: ['T-Bar Row', 'Landmine Row'] },
  { id: 'hk_cable_row', name: 'Half-kneeling cable row', group: 'Back', eq: ['cable'], kind: 'mid', unit: 'lb', start: 30, side: 'arm', stress: {}, fitbod: ['1/2 Kneeling Shotgun Row', 'Shotgun Row', 'Half Kneeling Cable Row'] },
  { id: 'wide_pulldown', name: 'Wide-grip lat pulldown', group: 'Back', eq: ['cable'], kind: 'big', unit: 'lb', start: 80, stress: { shoulder: 1 }, fitbod: ['Wide Grip Lat Pulldown', 'Lat Pulldown'] },
  { id: 'rev_pulldown', name: 'Reverse-grip pulldown', group: 'Back', eq: ['cable'], kind: 'mid', unit: 'lb', start: 70, stress: { elbow: 1 }, fitbod: ['Reverse Grip Pull Down', 'Reverse Grip Lat Pulldown'] },
  { id: 'vbar_pulldown', name: 'V-bar pulldown', group: 'Back', eq: ['cable'], kind: 'mid', unit: 'lb', start: 70, stress: {}, fitbod: ['V-Bar Pulldown', 'Close Grip Lat Pulldown'] },
  { id: 'wide_pullup', name: 'Wide-grip pull-up', group: 'Back', eq: ['pullup'], kind: 'big', unit: 'bw', start: 4, stress: { shoulder: 1, elbow: 1 }, fitbod: ['Wide Grip Pull Up'] },
  { id: 'neg_pullup', name: 'Negative pull-up', group: 'Back', eq: ['pullup'], kind: 'mid', unit: 'bw', start: 5, stress: { elbow: 1 }, fitbod: ['Negative Pull Up'] },
  { id: 'dead_hang', name: 'Dead hang', group: 'Back', eq: ['pullup'], kind: 'core', unit: 'sec', start: 30, stress: {}, fitbod: ['Dead Hang'] },
  { id: 'db_pullover', name: 'Dumbbell pullover', group: 'Back', eq: ['dumbbell', 'bench'], kind: 'iso', unit: 'lb', start: 25, stress: { shoulder: 1 }, fitbod: ['Dumbbell Pullover'] },
  { id: 'db_shrug', name: 'Dumbbell shrug', group: 'Back', eq: ['dumbbell'], kind: 'iso', unit: 'lb', start: 45, stress: {}, fitbod: ['Dumbbell Shrug'] },
  { id: 'fb_barbellshrug', name: 'Barbell shrug', group: 'Back', eq: ['barbell'], kind: 'iso', unit: 'lb', start: 135, stress: {}, fitbod: ['Barbell Shrug'] },
  // Hamstrings and hinges
  { id: 'db_sldl', name: 'Dumbbell stiff-legged deadlift', group: 'Hamstrings', eq: ['dumbbell'], kind: 'big', unit: 'lb', start: 30, stress: { lowback: 1 }, fitbod: ['Dumbbell Stiff Legged Deadlift'] },
  { id: 'fb_dumbbellgoodmorning', name: 'Dumbbell good morning', group: 'Hamstrings', eq: ['dumbbell'], kind: 'mid', unit: 'lb', start: 20, stress: { lowback: 1 }, fitbod: ['Dumbbell Good Morning'] },
  { id: 'fb_goodmorning', name: 'Barbell good morning', group: 'Hamstrings', eq: ['barbell'], kind: 'mid', unit: 'lb', start: 65, stress: { lowback: 2 }, fitbod: ['Good Morning', 'Barbell Good Morning'] },
  { id: 'sa_kb_deadlift', name: 'Single-arm kettlebell deadlift', group: 'Hamstrings', eq: ['kettlebell'], kind: 'mid', unit: 'lb', start: 35, side: 'arm', stress: {}, fitbod: ['Single Arm Kettlebell Deadlift'] },
  { id: 'sl_kb_deadlift', name: 'Single-leg kettlebell deadlift', group: 'Hamstrings', eq: ['kettlebell'], kind: 'mid', unit: 'lb', start: 26, side: 'leg', stress: {}, fitbod: ['Single Leg Kettlebell Deadlift'] },
  { id: 'sa_kb_swing', name: 'Single-arm kettlebell swing', group: 'Hamstrings', eq: ['kettlebell'], kind: 'mid', unit: 'lb', start: 26, side: 'arm', stress: { lowback: 1 }, fitbod: ['Single Arm Kettlebell Swing', 'Alternating Single Arm Kettlebell Swing'] },
  { id: 'fb_sumodeadlift', name: 'Sumo deadlift', group: 'Hamstrings', eq: ['barbell'], kind: 'big', unit: 'lb', start: 135, stress: { lowback: 1, knee: 1 }, fitbod: ['Sumo Deadlift'] },
  { id: 'db_sumo_dl', name: 'Dumbbell sumo deadlift', group: 'Hamstrings', eq: ['dumbbell'], kind: 'mid', unit: 'lb', start: 35, stress: { knee: 1 }, fitbod: ['Dumbbell Sumo Deadlift'] },
  { id: 'fb_deadlift', name: 'Deadlift', group: 'Hamstrings', eq: ['barbell'], kind: 'big', unit: 'lb', start: 135, stress: { lowback: 2 }, fitbod: ['Deadlift', 'Barbell Deadlift'] },
  { id: 'db_rdl_row', name: 'Dumbbell RDL to row', group: 'Hamstrings', eq: ['dumbbell'], kind: 'mid', unit: 'lb', start: 20, stress: { lowback: 1 }, fitbod: ['Dumbbell Romanian Deadlift to Bent Over Row'] },
  // Legs, arms, chest and core you can do at home
  { id: 'fb_frontsquat', name: 'Barbell front squat', group: 'Quads', eq: ['barbell'], kind: 'big', unit: 'lb', start: 95, stress: { knee: 2, wrist: 1 }, fitbod: ['Front Squat', 'Barbell Front Squat'] },
  { id: 'db_lateral_lunge', name: 'Dumbbell lateral lunge', group: 'Glutes', eq: ['dumbbell'], kind: 'mid', unit: 'lb', start: 12, side: 'leg', stress: { knee: 2 }, fitbod: ['Dumbbell Lateral Lunge', 'Lateral Lunge'] },
  { id: 'sl_db_hip_thrust', name: 'Single-leg dumbbell hip thrust', group: 'Glutes', eq: ['dumbbell', 'bench'], kind: 'mid', unit: 'lb', start: 10, side: 'leg', stress: {}, fitbod: ['Single Leg Dumbbell Hip Thrust', 'Single Leg Hip Thrust'] },
  { id: 'frog_pump', name: 'Frog pump', group: 'Glutes', eq: [], kind: 'iso', unit: 'bw', start: 20, stress: {}, fitbod: ['Frog Pump', 'Frog Pumps'] },
  { id: 'cross_hammer', name: 'Cross-body hammer curl', group: 'Biceps', eq: ['dumbbell'], kind: 'iso', unit: 'lb', start: 20, stress: {}, fitbod: ['Cross Body Hammer Curl'] },
  { id: 'zottman_curl', name: 'Zottman curl', group: 'Biceps', eq: ['dumbbell'], kind: 'iso', unit: 'lb', start: 15, stress: { elbow: 1 }, fitbod: ['Zottman Curl'] },
  { id: 'db_squeeze_press', name: 'Dumbbell squeeze press', group: 'Chest', eq: ['dumbbell', 'bench'], kind: 'mid', unit: 'lb', start: 30, stress: {}, fitbod: ['Dumbbell Squeeze Press', 'Close Grip Dumbbell Press'] },
  { id: 'db_woodchop', name: 'Dumbbell woodchop', group: 'Core', eq: ['dumbbell'], kind: 'core', unit: 'lb', start: 12, side: 'side', stress: { lowback: 1 }, fitbod: ['Dumbbell Woodchop', 'Dumbbell Wood Chop'] },
  { id: 'hollow_hold', name: 'Hollow hold', group: 'Core', eq: [], kind: 'core', unit: 'sec', start: 20, stress: { lowback: 1 }, fitbod: ['Hollow Hold', 'Hollow Body Hold'] }
);

// v3.7: one side at a time. The rep count is per side (12 = 12 each arm, 24 in all), and the app says so.
(function () {
  const SIDE = {
    arm: ['db_row', 'sa_cable_row', 'kb_gorilla_row', 'conc_curl', 'cable_kickback', 'kb_press'],
    leg: ['sl_rdl', 'reverse_lunge', 'step_up', 'walking_lunge', 'split_squat', 'curtsy_lunge', 'sl_calf_raise', 'cable_leg_curl', 'cable_kickback_glute', 'cable_abduction', 'tke', 'sl_glute_bridge', 'donkey_kick', 'fire_hydrant', 'clamshell'],
    side: ['pallof', 'woodchop', 'side_plank'],
  };
  Object.keys(SIDE).forEach((k) => SIDE[k].forEach((id) => { const e = window.EXERCISES.find((x) => x.id === id); if (e) e.side = k; }));
})();

// ---------- v4.2: named plans. Place x goal x weekly split = 16 plans, each with its own name, line, colors and motion ----------
// Strength plans burn (flame); tone plans move (speed lines). Length, sore joints and steps tune a plan but don't rename it.
window.PLANS = {
  gym_strength_ppl:    { name: 'Iron Trinity',      line: 'Push, pull, legs. Heavy, one day each.',          c1: '#ffb020', c2: '#ff3b1f' },
  gym_strength_ul:     { name: 'Steel Split',       line: 'Upper, lower. Heavy and often.',                   c1: '#ffcf3a', c2: '#e2471b' },
  gym_strength_full:   { name: 'Full Forge',        line: 'Every big lift, every session.',                   c1: '#ffd84d', c2: '#ff6a1a' },
  gym_strength_glute:  { name: 'Glute Furnace',     line: 'Heavy hips and legs, upper day to balance.',       c1: '#ff9a5c', c2: '#e0245e' },
  gym_tone_ppl:        { name: 'Razor Rotation',    line: 'Push, pull, legs at a fast pace.',                 c1: '#3fe0ff', c2: '#5b5bff' },
  gym_tone_ul:         { name: 'Lean Machine',      line: 'Upper, lower. Short rests, high reps.',            c1: '#3ff0b5', c2: '#1a8bff' },
  gym_tone_full:       { name: 'Full Throttle',     line: 'Whole body, quick and sweaty.',                    c1: '#ffe14d', c2: '#ff4fb8' },
  gym_tone_glute:      { name: 'Sculpt Engine',     line: 'Glutes and legs, lean and shaped.',                c1: '#ff7ad9', c2: '#8a5bff' },
  home_strength_ppl:   { name: 'Garage Grinder',    line: 'Dumbbell push, pull, legs. As heavy as you own.',  c1: '#ffa040', c2: '#c8321c' },
  home_strength_ul:    { name: 'Home Iron',         line: 'Upper, lower, with the weights you have.',         c1: '#f0b84a', c2: '#c2461d' },
  home_strength_full:  { name: 'Homegrown Hulk',    line: 'Full-body strength from your living room.',        c1: '#ffe066', c2: '#e2571b' },
  home_strength_glute: { name: 'Iron Peach',        line: 'Glute strength at home, slow and heavy.',          c1: '#ffa07a', c2: '#d6336c' },
  home_tone_ppl:       { name: 'Living Room Shred', line: 'Push, pull, legs, fast, at home.',                 c1: '#4fd8ff', c2: '#3a6bff' },
  home_tone_ul:        { name: 'Couch to Cut',      line: 'Upper, lower. Quick sessions at home.',            c1: '#5ff0d0', c2: '#2a8bff' },
  home_tone_full:      { name: 'Full Send',         line: 'Whole body, short rests, no gym needed.',          c1: '#fff06a', c2: '#ff5fa0' },
  home_tone_glute:     { name: 'Peach Sculpt',      line: 'Glutes and legs, toned at home.',                  c1: '#ff8ad9', c2: '#9a6bff' },
};
window.planFor = (place, goal, split) => {
  const key = (place === 'home' ? 'home' : 'gym') + '_' + (goal === 'tone' ? 'tone' : 'strength') + '_' + (SPLITS[split] ? split : 'ppl');
  return Object.assign({ key, fx: goal === 'tone' ? 'speed' : 'flame', n: Object.keys(window.PLANS).indexOf(key) + 1 }, window.PLANS[key]);
};

// ---------- v4.2: plan add-ons. Pick any on top of your plan; they show on your plan card. ----------
// The finger warm-up, 5 minutes in all. The 10 s on / 20 s off, feet-on-the-floor pulls follow the low-load routine in PMC11576708; the moves, the grips picked for a beginner and the length are ours.
window.FINGERS = [
  { secs: 20, name: 'Wrist circles', how: 'Slow and loose, both directions.' },
  { secs: 20, name: 'Open and close', how: 'Spread your fingers wide, then make a loose fist.' },
  { secs: 20, name: 'Finger curls', how: 'Bend just your fingertips, then roll down into a fist and back up.' },
].concat(...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => {
  const g = n <= 4 ? ['Open hand, all four fingers', 'Biggest edge. Fingers nearly straight, thumb off.'] : n <= 6 ? ['Open hand, first three fingers', 'Same big edge, little finger off.'] : ['Half crimp, all four fingers', 'Fingers bent about 90°, thumb off.'];
  return [{ secs: 10, name: g[0], how: g[1], pull: n }, { secs: 20, name: n === 8 ? 'Shake out' : 'Rest', how: n === 8 ? 'Last one done. Shake your hands loose.' : n === 4 || n === 6 ? 'Next grip: ' + (n === 4 ? 'first three fingers.' : 'half crimp.') : 'Let go and shake your hands loose.', rest: n }];
}));
window.ADDONS = {
  bench: {
    name: 'Jeremy Chest', by: 'Ryan’s 400-lb bench method, from Jeremy Ethier', day: 'Your pressing day (push, upper or full body)', c1: '#ffffff', c2: '#ff3b1f',
    does: [
      'Heavy barbell bench first. Base 4×6, Build 4×5, Strength 3×3, then an easy Deload.',
      'Went heavy in the last 5 days? That chest day is a light, explosive speed day (6×3) instead.',
      'Warm-up ramp: empty bar for 10, then fewer reps as the weight climbs to your top set.',
      'Tell it where the bar slows down. Next chest day adds a lift for that spot.',
      'Size work after: incline press for 12s, flyes for 15s.',
    ],
  },
  climb: { // v4.16: S.climb = the open session, S.climbs = finished ones
    name: 'Climb Time', by: 'Finger warm-up, then bouldering', day: 'Every other gym day, after your lifts', c1: '#ffffff', c2: '#0f9d76',
    does: [
      '5 minutes on the finger board: light pulls, feet on the floor.',
      'Then a 25-minute timer for climbing.',
      'It’s on top of your normal workout time, and your lifts stay the same.',
      'Not feeling it? Skip it with one tap.',
    ],
  },
};

// ---------- v4.3: lifts for the new equipment (animations in poses.js) ----------
window.EXERCISES.push(
  { id: 'fb_loopbandstandingchestpress', name: 'Band chest press', group: 'Chest', eq: ['band'], kind: 'mid', unit: 'bw', start: 12, stress: { shoulder: 1 }, fitbod: ['Loop Band Standing Chest Press'] },
  { id: 'band_pull_apart', name: 'Band pull-apart', group: 'Shoulders', eq: ['band'], kind: 'iso', unit: 'bw', start: 15, stress: {}, fitbod: ['Band Pull Apart'] },
  { id: 'band_curl', name: 'Band curl', group: 'Biceps', eq: ['band'], kind: 'iso', unit: 'bw', start: 15, stress: { elbow: 1 }, fitbod: ['Banded Curl', 'Band Bicep Curl'] },
  { id: 'band_pushdown', name: 'Band pushdown', group: 'Triceps', eq: ['band'], kind: 'iso', unit: 'bw', start: 15, stress: { elbow: 1 }, fitbod: ['Band Tricep Pushdown'] },
  { id: 'band_row', name: 'Seated band row', group: 'Back', eq: ['band'], kind: 'mid', unit: 'bw', start: 15, stress: {}, fitbod: ['Seated Band Row', 'Band Row'] },
  { id: 'ez_curl', name: 'EZ bar curl', group: 'Biceps', eq: ['ezbar'], kind: 'iso', unit: 'lb', start: 45, stress: { elbow: 1 }, fitbod: ['EZ-Bar Curl', 'EZ Bar Curl'] },
  { id: 'ez_skull', name: 'EZ bar skullcrusher', group: 'Triceps', eq: ['ezbar', 'bench'], kind: 'iso', unit: 'lb', start: 40, stress: { elbow: 2 }, fitbod: ['EZ-Bar Skullcrusher', 'EZ Bar Skullcrusher'] },
  { id: 'trap_dl', name: 'Trap bar deadlift', group: 'Glutes', eq: ['trapbar'], kind: 'big', unit: 'lb', start: 135, stress: { lowback: 1, knee: 1 }, fitbod: ['Trap Bar Deadlift', 'Hex Bar Deadlift'] },
  { id: 'smith_squat', name: 'Smith machine squat', group: 'Quads', eq: ['smith'], kind: 'big', unit: 'lb', start: 95, stress: { knee: 2, lowback: 1 }, fitbod: ['Smith Machine Squat'] },
  { id: 'smith_bench', name: 'Smith machine bench press', group: 'Chest', eq: ['smith', 'bench'], kind: 'big', unit: 'lb', start: 95, stress: { shoulder: 1, elbow: 1 }, fitbod: ['Smith Machine Bench Press'] },
  { id: 'smith_incline', name: 'Smith machine incline press', group: 'Chest', eq: ['smith', 'bench'], kind: 'big', unit: 'lb', start: 85, stress: { shoulder: 1, elbow: 1 }, fitbod: ['Smith Machine Incline Bench Press'] },
  { id: 'leg_press', name: 'Leg press', group: 'Quads', eq: ['legpress'], kind: 'big', unit: 'lb', start: 180, stress: { knee: 1 }, fitbod: ['Leg Press', 'Machine Leg Press'] },
  { id: 'leg_ext', name: 'Leg extension', group: 'Quads', eq: ['legmachine'], kind: 'iso', unit: 'lb', start: 50, stress: { knee: 2 }, fitbod: ['Leg Extension', 'Machine Leg Extension'] },
  { id: 'seated_leg_curl', name: 'Seated leg curl', group: 'Hamstrings', eq: ['legmachine'], kind: 'iso', unit: 'lb', start: 50, stress: { knee: 1 }, fitbod: ['Seated Leg Curl', 'Machine Leg Curl', 'Leg Curl'] },
  { id: 'machine_chest_press', name: 'Machine chest press', group: 'Chest', eq: ['chestmachine'], kind: 'big', unit: 'lb', start: 70, stress: { shoulder: 1 }, fitbod: ['Machine Chest Press', 'Chest Press'] },
  { id: 'pec_deck', name: 'Pec deck fly', group: 'Chest', eq: ['chestmachine'], kind: 'iso', unit: 'lb', start: 50, stress: { shoulder: 1 }, fitbod: ['Pec Deck', 'Machine Fly', 'Butterfly'] },
  { id: 'captains_knee_raise', name: 'Captain’s chair knee raise', group: 'Core', eq: ['dip'], kind: 'core', unit: 'bw', start: 12, stress: {}, fitbod: ['Captain’s Chair Knee Raise', "Captain's Chair Leg Raise", 'Vertical Knee Raise'] },
  { id: 'fb_boxjump', name: 'Box jump', group: 'Cardio', eq: ['box'], kind: 'core', unit: 'bw', start: 8, stress: { knee: 2 }, fitbod: ['Box Jump'] },
  { id: 'mb_slam', name: 'Medicine ball slam', group: 'Cardio', eq: ['medball'], kind: 'core', unit: 'bw', start: 12, stress: { lowback: 1, shoulder: 1 }, fitbod: ['Medicine Ball Slam', 'Ball Slam'] },
  { id: 'mb_russian_twist', name: 'Medicine ball Russian twist', group: 'Core', eq: ['medball'], kind: 'core', unit: 'bw', start: 20, stress: { lowback: 1 }, fitbod: ['Medicine Ball Russian Twist'] },
  { id: 'wall_ball', name: 'Wall ball', group: 'Quads', eq: ['medball'], kind: 'mid', unit: 'bw', start: 12, stress: { knee: 1, shoulder: 1 }, fitbod: ['Wall Ball'] },
  { id: 'fb_trxrow', name: 'Suspension row', group: 'Back', eq: ['trx'], kind: 'mid', unit: 'bw', start: 12, stress: {}, fitbod: ['TRX Row', 'Suspension Row'] },
);
// Where the new lifts can come up. Appended last, so plans without that equipment don't change at all.
(() => {
  const ADD = {
    push: { 'Main press': ['smith_bench', 'machine_chest_press'], Incline: ['smith_incline', 'fb_loopbandstandingchestpress'], 'Chest fly': ['pec_deck'], Triceps: ['band_pushdown'], 'Triceps 2': ['ez_skull'], Core: ['captains_knee_raise', 'mb_russian_twist'] },
    pull: { 'Row 2': ['fb_trxrow', 'band_row'], 'Rear delts': ['band_pull_apart'], Biceps: ['ez_curl'], 'Biceps 2': ['band_curl'], Core: ['captains_knee_raise'] },
    legs: { Hinge: ['trap_dl'], Quads: ['leg_press', 'smith_squat', 'leg_ext'], 'Single leg': ['seated_leg_curl'], Core: ['mb_russian_twist'] },
    upper: { Press: ['smith_bench', 'machine_chest_press', 'fb_loopbandstandingchestpress'], Row: ['fb_trxrow', 'band_row'], Biceps: ['ez_curl', 'band_curl'], Triceps: ['band_pushdown'] },
    lower: { Hinge: ['trap_dl'], Squat: ['leg_press', 'smith_squat'], Hamstrings: ['seated_leg_curl'] },
    full: { Squat: ['leg_press'], Press: ['machine_chest_press'], Row: ['fb_trxrow', 'band_row'], Core: ['mb_russian_twist'] },
    glutes: { Hinge: ['trap_dl'], Squat: ['leg_press'] },
    upper_core: { Press: ['machine_chest_press', 'fb_loopbandstandingchestpress'], Row: ['fb_trxrow', 'band_row'], 'Back delts': ['band_pull_apart'], Arms: ['band_curl'] },
    circuit: { 'Squat press': ['wall_ball'], Cardio: ['fb_boxjump', 'mb_slam'], Row: ['fb_trxrow', 'band_row'], Core: ['mb_russian_twist'] },
  };
  for (const d in ADD) for (const lbl in ADD[d]) { const sl = DAYS[d] && DAYS[d].slots.find((x) => x.label === lbl); if (sl) ADD[d][lbl].forEach((id) => { if (!sl.ex.includes(id)) sl.ex.push(id); }); }
})();

// v5.0: the 25 top picks from the exercise research. Starting weights are light guesses. Plans never pick these by themselves (they are not in DAYS):
// they are in the library, in Add exercise, and in Replace for the same muscle group. steady: a hold that does not get longer each time.
window.EXERCISES.push(
  { id: "db_rolling_ext", name: "Rolling dumbbell triceps extension", group: "Triceps", eq: ["dumbbell"], kind: "iso", unit: "lb", start: 12.5, stress: {"elbow": 1}, fitbod: ["Rolling dumbbell triceps extension"] },
  { id: "pushup_plus", name: "Push-up plus", group: "Chest", eq: [], kind: "mid", unit: "bw", start: 8, stress: {"wrist": 1}, fitbod: ["Push-up plus"] },
  { id: "db_handle_pushup", name: "Dumbbell-handle push-up", group: "Chest", eq: ["dumbbell"], kind: "mid", unit: "bw", start: 10, stress: {}, fitbod: ["Dumbbell-handle push-up"] },
  { id: "cross_cable_ext", name: "Cross-body cable triceps extension", group: "Triceps", eq: ["cable"], kind: "iso", unit: "lb", start: 10, stress: {"elbow": 1}, fitbod: ["Cross-body cable triceps extension"] },
  { id: "sa_kb_floor_press", name: "Single-arm kettlebell floor press", group: "Chest", eq: ["kettlebell"], kind: "mid", unit: "lb", start: 26, side: "arm", stress: {"elbow": 1}, fitbod: ["Single-arm kettlebell floor press"] },
  { id: "hk_sa_pulldown", name: "Half-kneeling one-arm pulldown", group: "Back", eq: ["cable"], kind: "mid", unit: "lb", start: 30, side: "arm", stress: {}, fitbod: ["Half-kneeling one-arm pulldown"] },
  { id: "db_rev_wrist_curl", name: "Reverse wrist curl", group: "Forearms", eq: ["dumbbell"], kind: "iso", unit: "lb", start: 5, stress: {"elbow": 1, "wrist": 1}, fitbod: ["Reverse wrist curl"] },
  { id: "band_pullup", name: "Band-assisted pull-up", group: "Back", eq: ["pullup", "band"], kind: "big", unit: "bw", start: 8, stress: {"elbow": 1, "shoulder": 1}, fitbod: ["Band-assisted pull-up"] },
  { id: "db_wrist_curl", name: "Dumbbell wrist curl", group: "Forearms", eq: ["dumbbell"], kind: "iso", unit: "lb", start: 10, stress: {"elbow": 1, "wrist": 1}, fitbod: ["Dumbbell wrist curl"] },
  { id: "scap_pullup", name: "Scapular pull-up", group: "Back", eq: ["pullup"], kind: "mid", unit: "bw", start: 8, stress: {"shoulder": 1}, fitbod: ["Scapular pull-up"] },
  { id: "tibialis_raise", name: "Wall tibialis raise", group: "Calves", eq: [], kind: "iso", unit: "bw", start: 15, stress: {}, fitbod: ["Wall tibialis raise"] },
  { id: "seated_db_calf_raise", name: "Seated dumbbell calf raise", group: "Calves", eq: ["dumbbell", "bench"], kind: "iso", unit: "lb", start: 25, stress: {}, fitbod: ["Seated dumbbell calf raise"] },
  { id: "lateral_step_down", name: "Lateral step-down", group: "Quads", eq: ["box"], kind: "mid", unit: "bw", start: 8, side: "leg", stress: {"knee": 1}, fitbod: ["Lateral step-down"] },
  { id: "side_lying_abduction", name: "Side-lying hip abduction", group: "Glutes", eq: [], kind: "iso", unit: "bw", start: 12, side: "leg", stress: {}, fitbod: ["Side-lying hip abduction"] },
  { id: "spanish_squat", name: "Spanish squat hold", group: "Quads", eq: ["band"], kind: "mid", unit: "sec", start: 20, stress: {"knee": 1}, fitbod: ["Spanish squat hold"] },
  { id: "side_er", name: "Side-lying external rotation", group: "Shoulders", eq: ["dumbbell"], kind: "iso", unit: "lb", start: 2, side: "arm", stress: {}, fitbod: ["Side-lying external rotation"] },
  { id: "band_er", name: "Band external rotation", group: "Shoulders", eq: ["band"], kind: "iso", unit: "bw", start: 12, side: "arm", stress: {}, fitbod: ["Band external rotation"] },
  { id: "db_scaption", name: "Dumbbell scaption raise", group: "Shoulders", eq: ["dumbbell"], kind: "iso", unit: "lb", start: 5, stress: {}, fitbod: ["Dumbbell scaption raise"] },
  { id: "wall_slide", name: "Forearm wall slide", group: "Shoulders", eq: [], kind: "iso", unit: "bw", start: 10, stress: {}, fitbod: ["Forearm wall slide"] },
  { id: "chin_tuck", name: "Chin tuck", group: "Mobility", eq: [], kind: "iso", unit: "bw", start: 8, stress: {"neck": 1}, fitbod: ["Chin tuck"] },
  { id: "bird_dog", name: "Bird dog", group: "Core", eq: [], kind: "core", unit: "bw", start: 5, side: "side", stress: {}, fitbod: ["Bird dog"] },
  { id: "suitcase_carry", name: "Suitcase carry", group: "Core", eq: ["dumbbell"], kind: "mid", unit: "lb", start: 30, reps: 30, repWord: "steps", side: "arm", stress: {"lowback": 1}, fitbod: ["Suitcase carry"] },
  { id: "mcgill_curlup", name: "McGill curl-up", group: "Core", eq: [], kind: "core", unit: "bw", start: 4, side: "leg", stress: {}, fitbod: ["McGill curl-up"] },
  { id: "march_in_place", name: "March in place", group: "Cardio", eq: [], kind: "core", unit: "sec", start: 45, stress: {}, fitbod: ["March in place"] },
  { id: "hip_flexor_stretch", name: "Half-kneeling hip flexor stretch", group: "Mobility", eq: [], kind: "core", unit: "sec", start: 30, side: "leg", steady: true, stress: {"knee": 1}, fitbod: ["Half-kneeling hip flexor stretch"] },
);
// Lifts that load or pull on the neck
[['db_shrug', 1], ['fb_barbellshrug', 1], ['crunch', 1], ['fb_situp', 1], ['bicycle_crunch', 1], ['back_squat', 1]].forEach(([id, n]) => { const e = window.EXERCISES.find((x) => x.id === id); if (e) e.stress = Object.assign({}, e.stress, { neck: n }); });
