// Exercises and starter programs. Luke edits these on the coach page. This file is only the starting point.
// kind: load = weight x reps, reps = bodyweight reps, time = seconds held
// inc = smallest weight change, step = normal jump, gear = what you need
const X = (name, kind, gear, cues, swap = [], o = {}) => ({ name, kind, gear, cues, swap, inc: 5, step: 5, video: '', ...o });

export const EXERCISES = {
  // Lower body
  'goblet-squat': X('Goblet squat', 'load', 'dumbbell', ['Hold the weight close to your chest', 'Sit straight down between your hips', 'Whole foot stays on the floor'], ['bodyweight-squat', 'front-squat', 'leg-press']),
  'front-squat': X('Front squat', 'load', 'barbell', ['Elbows high, chest tall', 'Brace before you go down', 'Drive up evenly through both feet'], ['goblet-squat', 'back-squat', 'leg-press'], { step: 10 }),
  'back-squat': X('Back squat', 'load', 'barbell', ['Big breath, brace, then move', 'Knees follow your toes', 'Only go as deep as you can stay tight'], ['front-squat', 'goblet-squat', 'leg-press'], { step: 10 }),
  'leg-press': X('Leg press', 'load', 'machine', ['Lower back stays on the pad', 'Smooth on the way down', "Don't slam the knees straight"], ['goblet-squat', 'split-squat'], { step: 10, inc: 10 }),
  'bodyweight-squat': X('Tempo squat', 'reps', 'none', ['Three seconds down', 'One second at the bottom', 'Stand up strong'], ['goblet-squat'], { max: 25 }),
  'trap-deadlift': X('Trap bar deadlift', 'load', 'barbell', ['Push the floor away', 'Back stays flat the whole time', 'Stand tall, no leaning back'], ['rdl', 'kb-swing'], { step: 10 }),
  'rdl': X('Romanian deadlift', 'load', 'dumbbell', ['Hips go back, shins stay still', 'Weight slides down your legs', 'Stop when your hamstrings are tight'], ['single-leg-rdl', 'trap-deadlift', 'hip-bridge'], { step: 10 }),
  'single-leg-rdl': X('Single-leg RDL', 'load', 'dumbbell', ['Soft knee on the standing leg', 'Hips stay square to the floor', 'Reach long through the back heel'], ['rdl', 'single-leg-bridge'], { each: true }),
  'split-squat': X('Split squat', 'load', 'dumbbell', ['Drop straight down', 'Front heel stays heavy', 'Torso leans slightly forward'], ['step-up', 'reverse-lunge', 'bw-split-squat'], { each: true }),
  'bw-split-squat': X('Bodyweight split squat', 'reps', 'none', ['Drop straight down', 'Front heel stays heavy', 'Control the last few inches'], ['split-squat'], { each: true, max: 20 }),
  'reverse-lunge': X('Reverse lunge', 'load', 'dumbbell', ['Step back, land soft', 'Front knee over the middle of your foot', 'Push through the front leg'], ['split-squat', 'step-up'], { each: true }),
  'step-up': X('Step-up', 'load', 'dumbbell', ['Whole foot on the box', 'No push from the back leg', 'Lower yourself slowly'], ['split-squat', 'reverse-lunge'], { each: true }),
  'cossack': X('Cossack squat', 'reps', 'none', ['Sit into one side', 'Other leg stays long', 'Chest up, slow and even'], ['lateral-lunge'], { each: true, max: 15 }),
  'lateral-lunge': X('Side lunge', 'load', 'dumbbell', ['Step wide, sit back', 'Knee follows the toes', 'Push off hard to come back'], ['cossack'], { each: true }),
  'hip-thrust': X('Hip thrust', 'load', 'barbell', ['Ribs down, chin tucked', 'Finish with your glutes, not your back', 'Pause one second at the top'], ['hip-bridge', 'single-leg-bridge'], { step: 10 }),
  'hip-bridge': X('Hip bridge', 'reps', 'none', ['Heels close to your hips', 'Squeeze at the top', 'Lower one bone at a time'], ['single-leg-bridge', 'hip-thrust'], { max: 25 }),
  'single-leg-bridge': X('Single-leg bridge', 'reps', 'none', ['Hips stay level', 'Push through the heel', 'Pause at the top'], ['hip-bridge', 'hip-thrust'], { each: true, max: 20 }),
  'calf-raise': X('Calf raise', 'load', 'dumbbell', ['Full stretch at the bottom', 'Pause at the top', 'No bouncing'], ['bw-calf-raise']),
  'bw-calf-raise': X('Single-leg calf raise', 'reps', 'none', ['Full stretch at the bottom', 'Pause at the top', 'Straight up, no rolling out'], ['calf-raise'], { each: true, max: 25 }),
  'nordic': X('Assisted Nordic curl', 'reps', 'partner', ['Straight line from knee to shoulder', 'Lower as slowly as you can', 'Hands catch you at the bottom'], ['slider-curl'], { max: 10 }),
  'slider-curl': X('Hamstring slider curl', 'reps', 'none', ['Hips stay high', 'Slide out slowly', 'Pull back with your heels'], ['nordic', 'hip-bridge'], { max: 15 }),
  // Dance strength
  'low-hold': X('Low squat hold', 'time', 'none', ['Sit as low as you can stay tall', 'Shoulders level and quiet', 'Breathe the whole time'], ['wall-sit'], { max: 90 }),
  'wall-sit': X('Wall sit', 'time', 'none', ['Thighs level with the floor', 'Back flat on the wall', 'Hands off your legs'], ['low-hold'], { max: 90 }),
  'low-pulse': X('Low level walks', 'time', 'none', ['Head stays at one height', 'Small steps, quiet feet', 'Hips stay loose above strong legs'], ['low-hold'], { max: 60 }),
  'heel-lift-squat': X('Heels-up squat', 'reps', 'none', ['Tall on the balls of your feet', 'Slow down, slow up', 'Ankles stay straight'], ['bodyweight-squat'], { max: 20 }),
  // Upper body
  'db-bench': X('Dumbbell bench press', 'load', 'dumbbell', ['Shoulder blades back and down', 'Elbows about 45 degrees', 'Press up and slightly in'], ['push-up', 'bench'], { step: 5 }),
  'bench': X('Bench press', 'load', 'barbell', ['Feet planted, shoulder blades pinned', 'Bar to mid chest', 'Have a spotter when it gets heavy'], ['db-bench', 'push-up']),
  'push-up': X('Push-up', 'reps', 'none', ['One straight line, head to heels', 'Chest leads, not hips', 'Hands on a bench if you need it easier'], ['db-bench'], { max: 30 }),
  'db-press': X('Overhead press', 'load', 'dumbbell', ['Ribs down, glutes tight', 'Press straight up', "Don't lean back"], ['pike-push-up'], { inc: 5 }),
  'pike-push-up': X('Pike push-up', 'reps', 'none', ['Hips high', 'Head goes forward of your hands', 'Slow on the way down'], ['db-press'], { max: 15 }),
  'row': X('One-arm row', 'load', 'dumbbell', ['Pull to your hip', 'Shoulder stays away from your ear', 'Slow on the way down'], ['band-row', 'cable-row'], { each: true }),
  'cable-row': X('Cable row', 'load', 'machine', ['Sit tall', 'Elbows go straight back', 'Squeeze for one second'], ['row', 'band-row']),
  'band-row': X('Band row', 'reps', 'band', ['Elbows go straight back', 'Squeeze for one second', 'Fight the band on the way out'], ['row'], { max: 25 }),
  'pull-up': X('Pull-up', 'reps', 'bar', ['Start from a dead hang', 'Elbows to your ribs', 'Use a band if you need one'], ['pulldown', 'band-row'], { max: 15 }),
  'pulldown': X('Lat pulldown', 'load', 'machine', ['Chest up', 'Pull to your collarbone', 'Slow on the way up'], ['pull-up', 'band-row']),
  // Power
  'broad-jump': X('Broad jump', 'reps', 'none', ['Swing hard, jump far', 'Land soft and hold it', 'Full rest between jumps'], ['box-jump', 'squat-jump'], { max: 6, power: true }),
  'box-jump': X('Box jump', 'reps', 'box', ['Quiet landing', 'Step down, never jump down', 'Lower box if you land deep'], ['squat-jump', 'broad-jump'], { max: 6, power: true }),
  'squat-jump': X('Squat jump', 'reps', 'none', ['Fast up, soft down', 'Reset before each one', 'Stop when you slow down'], ['box-jump'], { max: 8, power: true }),
  'lateral-bound': X('Side bound', 'reps', 'none', ['Push the floor sideways', 'Stick the landing for one second', 'Knee stays over your foot'], ['squat-jump'], { each: true, max: 6, power: true }),
  'med-ball': X('Rotational ball throw', 'reps', 'medicine ball', ['Load your back hip', 'Hips turn first, hands last', 'Throw it like you mean it'], ['kb-swing'], { each: true, max: 8, power: true }),
  'kb-swing': X('Kettlebell swing', 'load', 'kettlebell', ['Hips snap, arms float', 'Hinge, not squat', 'Stand tall at the top'], ['rdl', 'squat-jump'], { inc: 9, step: 9 }),
  'sprint': X('10-yard sprint', 'reps', 'space', ['Lean and push', 'Big first three steps', 'Walk back and rest fully'], ['squat-jump'], { max: 8, power: true }),
  // Core and carries
  'plank': X('Plank', 'time', 'none', ['Elbows under shoulders', 'Squeeze everything', 'Stop when your hips drop'], ['dead-bug'], { max: 75 }),
  'side-plank': X('Side plank', 'time', 'none', ['Elbow under shoulder', 'Hips high', 'Long neck'], ['pallof'], { each: true, max: 60 }),
  'dead-bug': X('Dead bug', 'reps', 'none', ['Low back stays on the floor', 'Breathe out as you reach', 'Slow beats fast'], ['plank'], { each: true, max: 15 }),
  'pallof': X('Pallof press', 'reps', 'band', ["Don't let it turn you", 'Press slowly, hold one second', 'Hips and ribs stay stacked'], ['side-plank'], { each: true, max: 15 }),
  'carry': X('Loaded carry', 'time', 'dumbbell', ['Walk tall', 'Shoulders down', 'Quick, short steps'], ['plank'], { max: 60 }),
};

const it = (ex, role, sets, lo, hi, rir = 2, rest = 90) => ({ ex, role, sets, lo, hi, rir, rest });

export const PROGRAMS = {
  'dance-strength': {
    name: 'Dance strength', for: 'dancers', weeks: 12, lightWeeks: [4, 8, 12],
    about: 'Two lower-body days a week for low levels that hold. Everything has a no-equipment swap.',
    phases: [
      { name: 'Foundation', from: 1, to: 4, why: 'Get strong in the positions you dance in.' },
      { name: 'Build', from: 5, to: 8, why: 'More weight and longer holds, so levels stay low for a whole song.', scheme: { main: { sets: 4, lo: 6, hi: 8 } } },
      { name: 'Stage ready', from: 9, to: 12, why: 'Less volume, more snap. Arrive fresh.', scheme: { main: { sets: 3, lo: 5, hi: 6 }, assist: { sets: 2 } } },
    ],
    days: [
      { name: 'Levels', items: [it('heel-lift-squat', 'prep', 2, 8, 10, 3, 45), it('goblet-squat', 'main', 3, 8, 10, 2, 120), it('split-squat', 'assist', 3, 8, 10, 2, 90), it('low-hold', 'skill', 3, 20, 30, 1, 60), it('side-plank', 'assist', 2, 20, 30, 1, 45)] },
      { name: 'Hips and drive', items: [it('hip-bridge', 'prep', 2, 10, 12, 3, 45), it('rdl', 'main', 3, 8, 10, 2, 120), it('cossack', 'assist', 3, 6, 8, 2, 75), it('low-pulse', 'skill', 3, 20, 30, 1, 60), it('dead-bug', 'assist', 2, 8, 10, 2, 45)] },
    ],
  },
  'athlete-power': {
    name: 'Athlete power', for: 'athletes', weeks: 8, lightWeeks: [4, 8],
    about: 'Three days a week of speed, strength and staying healthy. Jumps come first while you are fresh.',
    phases: [
      { name: 'Strength base', from: 1, to: 4, why: 'Build the engine before you ask it to go fast.' },
      { name: 'Power', from: 5, to: 8, why: 'Heavier lifts for fewer reps, and every jump at full speed.', scheme: { main: { sets: 4, lo: 4, hi: 5 } } },
    ],
    days: [
      { name: 'Lower strength', items: [it('box-jump', 'power', 3, 3, 4, 2, 90), it('back-squat', 'main', 3, 6, 8, 2, 150), it('single-leg-rdl', 'assist', 3, 8, 10, 2, 90), it('nordic', 'assist', 2, 4, 6, 1, 90), it('plank', 'assist', 2, 30, 45, 1, 45)] },
      { name: 'Upper strength', items: [it('med-ball', 'power', 3, 4, 5, 2, 75), it('db-bench', 'main', 3, 6, 8, 2, 120), it('row', 'main', 3, 8, 10, 2, 90), it('db-press', 'assist', 2, 8, 10, 2, 90), it('pallof', 'assist', 2, 8, 10, 2, 45)] },
      { name: 'Speed and hinge', items: [it('sprint', 'power', 4, 1, 2, 2, 120), it('lateral-bound', 'power', 3, 3, 4, 2, 75), it('trap-deadlift', 'main', 3, 5, 6, 2, 150), it('reverse-lunge', 'assist', 3, 8, 10, 2, 90), it('carry', 'assist', 3, 30, 40, 1, 75)] },
    ],
  },
  'general-strength': {
    name: 'Strong for life', for: 'everyone', weeks: 8, lightWeeks: [4, 8],
    about: 'Three simple full-body days. Good for anyone starting out or coming back.',
    phases: [
      { name: 'Learn', from: 1, to: 4, why: 'Own the movements and build the habit.' },
      { name: 'Build', from: 5, to: 8, why: 'Same moves, more weight.', scheme: { main: { sets: 3, lo: 6, hi: 8 } } },
    ],
    days: [
      { name: 'Day A', items: [it('goblet-squat', 'main', 3, 8, 10, 3, 90), it('push-up', 'assist', 3, 6, 10, 2, 75), it('row', 'main', 3, 8, 10, 2, 75), it('plank', 'assist', 2, 20, 30, 1, 45)] },
      { name: 'Day B', items: [it('rdl', 'main', 3, 8, 10, 3, 90), it('db-press', 'assist', 3, 8, 10, 2, 75), it('step-up', 'assist', 3, 8, 10, 2, 75), it('dead-bug', 'assist', 2, 8, 10, 2, 45)] },
      { name: 'Day C', items: [it('split-squat', 'main', 3, 8, 10, 2, 90), it('db-bench', 'main', 3, 8, 10, 2, 90), it('band-row', 'assist', 3, 10, 15, 2, 60), it('carry', 'assist', 3, 20, 30, 2, 60)] },
    ],
  },
};

// Tests to repeat every few weeks. better: up = higher is better, down = lower is better
export const TESTS = {
  'low-hold': { name: 'Low squat hold', unit: 'sec', better: 'up', for: ['dancers', 'everyone'] },
  'broad-jump': { name: 'Broad jump', unit: 'in', better: 'up', for: ['dancers', 'athletes'] },
  'vertical': { name: 'Vertical jump', unit: 'in', better: 'up', for: ['athletes'] },
  'sprint-10': { name: '10-yard sprint', unit: 'sec', better: 'down', for: ['athletes'] },
  'push-ups': { name: 'Push-ups in a row', unit: 'reps', better: 'up', for: ['dancers', 'athletes', 'everyone'] },
  'balance': { name: 'One-leg balance, eyes closed', unit: 'sec', better: 'up', for: ['dancers', 'everyone'] },
};

export const AREAS = ['Neck', 'Shoulder', 'Elbow or wrist', 'Back', 'Hip', 'Knee', 'Ankle or foot', 'Somewhere else'];
