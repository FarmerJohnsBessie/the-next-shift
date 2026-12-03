// The Next Shift — game content.
// Everything here is authored fiction for Team 12's EPIC project. Numbers are
// game mechanics chosen by the team, not estimates of real-world effects.

export const METERS = [
  { id: 'output', name: 'Orders', long: 'Orders', short: 'Orders go out on time', hint: 'Are orders going out on time? At 0, head office fires you.' },
  { id: 'safety', name: 'Safety', long: 'Safety', short: 'Robot problems get fixed', hint: 'Are near-misses getting fixed? At 0, someone gets badly hurt.' },
  { id: 'health', name: 'Health', long: 'Health', short: 'Workers stay healthy', hint: 'Do people get breaks and stay healthy? At 0, people burn out.' },
  { id: 'privacy', name: 'Privacy', long: 'Privacy', short: 'Little data on each worker', hint: 'How much about each worker is on file? At 0, it’s a scandal.' },
  { id: 'trust', name: 'Trust', long: 'Trust', short: 'Workers trust you', hint: 'Do workers trust you? At 0, they walk out.' },
];
export const METER_IDS = METERS.map((m) => m.id);
export const START = 60;
export const WIN_LINE = 50;
export const WEEKS_TOTAL = 5;
export const GROWTH = { fx: { output: -5 }, label: 'More orders every week', why: 'Demand grows every week, so standing still means falling behind.' };

export const DIALS = [
  {
    id: 'tracking',
    icon: 'scan',
    name: 'Tracking',
    q: 'What do the robots record about workers?',
    why: 'The robots’ sensors can see every worker, all shift. You decide what gets saved and what managers see.',
    options: [
      { id: 'individual', name: 'Everything, by name', desc: 'Each worker’s picks, speed, breaks and location are saved under their name. Managers can judge each person.', ex: 'Tim: 87 picks/hour, 3 breaks, 12 min standing still', fx: { output: 4, privacy: -10, trust: -3 } },
      { id: 'aggregate', name: 'Team totals only', desc: 'Robots count work done (items picked) for each team or zone. No names, so nobody can see who did what.', ex: 'Zone B: 1,240 items picked today. Robots waiting in aisle 7', fx: { output: 3, privacy: -2 } },
      { id: 'off', name: 'Nothing', desc: 'Robots only sense people so they don’t bump into them. No work is counted, so jams and slow spots are hard to find.', ex: '12 robots running, 2 charging', fx: { output: -7, safety: -2, privacy: 3 } },
    ],
  },
  {
    id: 'targets',
    icon: 'target',
    name: 'Speed goals',
    q: 'How do you get people to work fast?',
    why: 'Head office wants more orders out every week. You choose what kind of pressure to use.',
    options: [
      { id: 'ranking', name: 'Leaderboard', desc: 'A big screen ranks every worker by speed, live. Top few get a bonus, bottom few get warnings. People rush and skip breaks to keep their rank.', ex: '#1 Lee 96/hr … #12 Ana 41/hr (warning)', exLabel: 'Big screen', fx: { output: 5, health: -9, trust: -3, safety: -3 }, needs: { tracking: 'individual' }, lock: 'Needs “Everything, by name” (it ranks people by name)' },
      { id: 'team', name: 'Team bonus', desc: 'Each team gets a daily goal. If the team hits it, everyone gets a bonus. Nobody is ranked, but teammates may push each other to skip breaks.', fx: { output: 3, health: -3 } },
      { id: 'fixed', name: 'Fixed goals, no ranking', desc: 'Everyone has the same realistic daily goal, with time for breaks and training already built in. No ranking and no bonus race.', fx: { output: 1, health: 2 } },
    ],
  },
  {
    id: 'incident',
    icon: 'alert',
    name: 'Accidents',
    q: 'After a near-miss or accident, what data can investigators use?',
    why: 'Robots sometimes nearly hit people. To fix the cause, someone has to look at what happened.',
    options: [
      { id: 'everything', name: 'Everything about the worker', desc: 'Investigators can open the worker’s whole history: speed, breaks, where they were all shift. It can be used against them, so people stop reporting near-misses.', fx: { privacy: -4, trust: -3, safety: -2 } },
      { id: 'staged', name: 'Robot data first', desc: 'Start with the robot’s own logs (its sensors and route). Only if that isn’t enough, an independent reviewer can OK finding out who was there. Never used to punish.', fx: { safety: 2 } },
      { id: 'robotOnly', name: 'Robot data only', desc: 'Only the robot’s logs, ever. Nobody can find out which worker was involved, even when that’s the only way to find the cause.', fx: { safety: -2, privacy: 1 } },
    ],
  },
  {
    id: 'notice',
    icon: 'megaphone',
    name: 'Telling workers',
    q: 'What do workers know about the data on them?',
    why: 'People can’t question data they don’t know exists.',
    options: [
      { id: 'none', name: 'Nothing', desc: 'It’s in the hiring paperwork, but nobody explains it. Most workers don’t know what’s recorded.', fx: { trust: -4 } },
      { id: 'notice', name: 'A sign on the wall', desc: 'A poster explains what the robots record and why. Workers still can’t see their own data.', fx: { trust: 1 } },
      { id: 'rights', name: 'Tell them and show them', desc: 'Workers are told what’s recorded, can see their own data any time, and can challenge a decision made with it (like a warning). Answering them takes some manager time.', fx: { trust: 2, output: -1 } },
    ],
  },
  {
    id: 'retention',
    icon: 'archive',
    name: 'Keeping data',
    q: 'How long do you keep data about workers?',
    why: 'Old data can leak, or get used later for things nobody planned.',
    options: [
      { id: 'forever', name: 'Forever', desc: 'Nothing is ever deleted, in case it’s useful someday. The pile keeps growing.', fx: { privacy: -4 } },
      { id: 'ninety', name: '90 days', desc: 'Data is deleted after 3 months.', fx: { privacy: -2 } },
      { id: 'shift', name: 'Delete it every night', desc: 'Anything that links work to a person is deleted after each shift. Team totals and accident files are kept.', fx: { privacy: 2 } },
    ],
  },
];

// Used by tests and balance checks. The game itself starts with nothing picked.
export const PRESETS = [
  { id: 'max', name: 'Max output', desc: 'Track and rank everyone.', policy: { tracking: 'individual', targets: 'ranking', incident: 'everything', notice: 'none', retention: 'forever' } },
  { id: 'middle', name: 'Middle road', desc: 'No names on screen, but keep the files.', policy: { tracking: 'aggregate', targets: 'team', incident: 'everything', notice: 'notice', retention: 'ninety' } },
  { id: 'lock', name: 'Lock it down', desc: 'Record nothing about anyone.', policy: { tracking: 'off', targets: 'fixed', incident: 'robotOnly', notice: 'rights', retention: 'shift' } },
];
// The policies that pass all four rules.
export const ALIGNED = { tracking: 'aggregate', targets: 'fixed', incident: 'staged', notice: 'rights', retention: 'shift' };

// Team 12's alignment strategy, in short.
export const RULES = [
  { id: 1, short: 'No tracking individuals', title: 'No individual productivity tracking', text: 'Robots may not keep score on individual workers: no speed rankings, no break counts, no location history with a name on it, no automatic warnings. Not even “just for the busy season.”', why: 'A number can’t see why someone was slow (training a new hire, a blocked aisle). And people who feel watched skip breaks.' },
  { id: 2, short: 'Use team totals', title: 'Run the warehouse on team totals', text: 'Robots still sense people so they don’t hit them. Managers get work counts for teams or zones of at least 5 people, like “Zone B: 1,240 items picked.”', why: 'That’s enough to find jams and plan staff without judging one person. The 5-person minimum stops a “team” total from secretly being one person.' },
  { id: 3, short: 'Safety exception, with limits', title: 'A limited exception for accidents', text: 'After a near-miss or accident, look at the robot’s data first. If that doesn’t explain it, an independent reviewer can approve finding out who was there, for that one event only. It can never be used to punish the worker.', why: 'Safety sometimes needs names. But if reporting a near-miss gets you in trouble, people stop reporting.' },
  { id: 4, short: 'Tell, delete, let workers check', title: 'Tell workers, delete data, allow appeals', text: 'Tell workers what’s recorded before the robots start. Delete anything linking work to a person at the end of each shift. Let workers see their own data and challenge decisions made with it. A worker committee checks who looked at what.', why: 'Rules nobody can check get ignored, and data you don’t keep can’t leak or be misused later.' },
];

export const CRITIQUES = [
  { q: '“Without individual numbers, how do you deal with slow workers?”', a: 'The way managers always have: clear goals, watching the work, talking to people. In the game, every “slow worker” turns out to be a blocked aisle, a trainee or a bad route.' },
  { q: '“Can’t anonymous data still identify people?”', a: 'Yes. That’s why Rule 2 only allows totals for groups of 5 or more, and robots rotate between workers. See the Robot 07 scenario.' },
  { q: '“Safety investigations need to know who was there.”', a: 'Rule 3 allows that, for one accident, with an independent reviewer’s approval, and never for punishment. Priya’s story shows why: use a safety report against someone, and people stop reporting.' },
  { q: '“Won’t the accident exception become a loophole?”', a: 'Three locks: an independent reviewer, a fixed time window, and a worker committee that checks every look-up.' },
  { q: '“Workers agreed to tracking when they were hired.”', a: 'Someone who needs the job can’t really say no. And agreeing doesn’t stop the harm: skipped breaks, injuries, fear.' },
  { q: '“Just tell workers what you track. Isn’t that enough?”', a: 'No. Ontario already requires a written monitoring policy, and its own guide says that creates no right to privacy. Telling people doesn’t stop the data being used against them.' },
  { q: '“This will hurt business.”', a: 'Team totals still find jams, plan staffing and route robots. And regulators are moving this way: France fined Amazon’s warehouse company €32 million over worker tracking.' },
];

export const SOURCES = [
  { title: 'CNIL — Amazon France Logistique fined €32 million (Jan 2024)', url: 'https://www.edpb.europa.eu/news/national-news/2024/employee-monitoring-french-sa-fined-amazon-france-logistique-eu32-million_en', note: 'Scanner tracking of pauses and scan speed was found unlawful.' },
  { title: 'California DIR — Warehouse Quotas law (AB 701) FAQ', url: 'https://www.dir.ca.gov/dlse/FAQ_warehousequotas.htm', note: 'Quotas can’t block breaks or bathroom use. Workers can ask for their own speed data.' },
  { title: 'Ontario — Written policy on electronic monitoring of employees', url: 'https://www.ontario.ca/document/your-guide-employment-standards-act-0/written-policy-electronic-monitoring-employees', note: 'Employers must disclose monitoring, but this doesn’t limit it.' },
];

export const PEOPLE = {
  tim: { name: 'Tim', role: 'Order picker', skin: '#B57B4E', hair: 'crop', hairColor: '#2A1C14', top: '#F0B429', vest: true },
  priya: { name: 'Priya', role: 'Unloads the robots', skin: '#A86B45', hair: 'bun', hairColor: '#17110F', top: '#F0B429', vest: true },
  tom: { name: 'Tom', role: 'Warehouse worker', skin: '#E7B892', hair: 'side', hairColor: '#7A5233', top: '#F0B429', vest: true, beard: true },
  ana: { name: 'Ana', role: 'New hire', skin: '#C9926B', hair: 'long', hairColor: '#3B2417', top: '#F0B429', vest: true },
  kofi: { name: 'Kofi', role: 'Picker & safety rep', skin: '#5A3624', hair: 'shaved', hairColor: '#1A1210', top: '#F0B429', vest: true, beard: true },
  dana: { name: 'Dana', role: 'Shift supervisor', skin: '#EBC4A2', hair: 'bob', hairColor: '#B88A4B', top: '#2F5F8F', glasses: true },
  hale: { name: 'Mr. Hale', role: 'Boss at head office', skin: '#DDAE88', hair: 'part', hairColor: '#9AA0A4', top: '#26323B', suit: true },
  rosa: { name: 'Rosa', role: 'HR manager', skin: '#C08559', hair: 'curly', hairColor: '#2A1A12', top: '#7C4E8A' },
  lin: { name: 'Lin', role: 'IT', skin: '#EAC59F', hair: 'bobblack', hairColor: '#141414', top: '#3D7A68', glasses: true },
};

const c = (id, label, fx, out, why, extra = {}) => ({ id, label, fx, out, why, tone: 'good', rule: null, ...extra });

export const WEEKS = [
  { n: 1, name: 'The robots arrive', line: 'New robots, new workers, first problems.', slots: [['training'], ['jam']] },
  { n: 2, name: 'Pressure', line: 'Head office wants more speed.', slots: [['leaderboard', 'peer', 'mentor'], ['nearmiss']] },
  { n: 3, name: 'Busy season', line: '30% more orders than usual.', slots: [['rush'], ['reid', 'hr']] },
  { n: 4, name: 'Consequences', line: 'Your earlier choices come back.', slots: [['firing', 'tomask'], ['leak', 'auto']] },
  { n: 5, name: 'Final week', line: 'Last week before head office reviews you.', slots: [['contradiction', 'heat'], ['reporter', 'petition', 'committee']] },
];

export const EVENTS = {
  training: {
    who: 'lin',
    with: 'tom',
    title: 'New workers start today',
    dials: ['notice'],
    text: () => 'Tom and five other new workers start today. Lin from IT is showing them how to work with the robots. She asks you: “What should I tell them the robots record about them?”',
    choices: () => [
      c('tell', 'Tell them everything, plainly', { trust: 4, output: -2 }, 'Tom asks who sees his numbers. He gets a straight answer.', 'People can only question tracking they know about.', { rule: 4, flag: 'told' }),
      c('vague', 'Just say the robots help them pick', { output: 2 }, 'Training is quick. Nobody asks questions.', 'If workers find out later, they’ll trust you even less.', { rule: 4, tone: 'bad', flag: 'hidden' }),
      c('skip', 'Skip training. We’re busy', { output: 4, safety: -6, trust: -2 }, 'Two near-misses before lunch. Nobody knew where the robots turn.', 'Skipping safety training costs more than it saves.', { tone: 'bad', flag: 'skippedTraining' }),
    ],
  },

  jam: {
    who: 'dana',
    with: 'tim',
    title: 'Aisle 7 is slow',
    dials: ['tracking'],
    text: (s) =>
      ({
        individual: 'Aisle 7 is 20% slower than usual. Dana, the shift supervisor, checks the data: “Tim is the slowest picker in that aisle. Should I give him a warning?”',
        aggregate: 'Aisle 7 is 20% slower than usual. Your team-totals screen shows robots waiting in one corner of it. Dana, the shift supervisor: “Want me to pull each worker’s numbers to find who’s slow?”',
        off: 'Aisle 7 is 20% slower than usual. You record nothing, so nobody knows why. Dana, the shift supervisor: “Should I stand there with a stopwatch and time everyone?”',
      })[s.policy.tracking],
    choices: (s) =>
      ({
        individual: [
          c('writeup', 'Give Tim a warning', { output: 1, trust: -5, health: -4 }, 'Tim rushes, but the aisle stays slow. Nobody checked the real cause.', 'Tim was waiting for stuck robots. The data counted his waiting as slowness.', { rule: 1, tone: 'bad', flag: 'blamedTim' }),
          c('routes', 'Check the robot routes first', { output: 7 }, 'A pallet was blocking a turn. Robots queued behind it, and Tim was stuck waiting for them. Pallet moved. Fixed.', 'The problem was the route, not Tim.', { rule: 2, flag: 'fixedJam' }),
          c('rank', 'Post a speed ranking for Aisle 7', { output: 2, health: -5, trust: -3 }, 'Everyone rushes, but the aisle stays slow. Something is blocking it, and a ranking doesn’t find it.', 'Pushing people harder doesn’t clear a blocked aisle.', { rule: 1, tone: 'bad' }),
        ],
        aggregate: [
          c('heatmap', 'Go check that corner', { output: 8 }, 'A pallet was blocking a turn, so robots queued behind it. Moved it. Fixed.', 'Team data found the problem without naming anyone.', { rule: 2, flag: 'fixedJam' }),
          c('rates', 'Pull each worker’s numbers', { output: 1, privacy: -6, trust: -4 }, 'Dana builds a spreadsheet of each person’s speed by hand. It blames Tim. The real problem stays another day.', 'A spreadsheet of one person’s speed is still tracking them.', { rule: 1, tone: 'bad', flag: ['paperProfile', 'blamedTim'] }),
        ],
        off: [
          c('walk', 'Go and look yourself', { output: 3 }, 'After an hour of walking around, you find a pallet blocking a turn. Fixed, but slowly.', 'With no data, every problem takes an afternoon.', { rule: 2, tone: 'mixed', flag: 'fixedJam' }),
          c('stopwatch', 'Time everyone with a stopwatch', { output: 1, trust: -5, health: -3, privacy: -3 }, 'Tim gets a talk about his speed. The pallet stays.', 'A stopwatch is tracking by hand.', { rule: 1, tone: 'bad', flag: 'blamedTim' }),
          c('zone', 'Switch tracking to team totals', { output: 6 }, 'The team-totals screen shows robots stuck in one corner: a pallet. Fixed.', 'Team data solves problems without naming anyone.', { rule: 2, set: { tracking: 'aggregate' }, flag: 'fixedJam' }),
        ],
      })[s.policy.tracking],
  },

  leaderboard: {
    who: 'tim',
    with: 'ana',
    when: (s) => s.policy.targets === 'ranking',
    title: 'Tim is skipping water breaks',
    dials: ['targets'],
    text: () => 'The leaderboard ranks Tim #3. To stay there, he skips water breaks and stopped helping Ana, the new hire. His shoulder hurts. “If I stop for water, I drop down the board.”',
    choices: () => [
      c('takedown', 'Take the leaderboard down', { output: -4, health: 8, trust: 5 }, 'Tim refills his water, then goes to help Ana.', 'Take away the pressure and the behaviour goes too.', { rule: 1, set: { targets: 'fixed' }, flag: 'boardDown' }),
      c('mandatory', 'Keep it, but force breaks', { health: 2, output: -1, trust: -1 }, 'Tim takes his break and spends it checking his rank.', 'A break rule can’t beat a scoreboard.', { rule: 1, tone: 'mixed' }),
      c('double', 'Double the bonus for the top 5', { output: 6, health: -9, trust: -4, safety: -3 }, 'Speed goes up. So do skipped breaks. Ana is left on her own.', 'More pressure means more pain.', { rule: 1, tone: 'bad', flag: 'pushedHarder' }),
    ],
  },
  peer: {
    who: 'kofi',
    with: 'tim',
    when: (s) => s.policy.targets === 'team',
    title: '“Skip your water, we’re behind”',
    dials: ['targets'],
    text: () => 'Your team bonus only pays if the whole team hits its goal. Kofi tells you a coworker told Tim to skip his water break, so the team doesn’t miss it.',
    choices: () => [
      c('protect', 'Switch to fixed goals. Breaks never count', { health: 6, trust: 4, output: -2 }, 'Tim gets his water. Nobody complains.', 'Team goals can pressure people too.', { set: { targets: 'fixed' } }),
      c('sortout', 'Let the team sort it out', { health: -5, trust: -3 }, 'Workers start watching each other’s breaks.', 'Coworkers policing each other is still policing.', { tone: 'bad' }),
      c('ranks', 'Rank everyone to find who’s slow', { output: 4, privacy: -6, trust: -6, health: -3 }, 'Now everyone’s name is on the screen.', 'One argument isn’t a reason to track everybody.', { rule: 1, tone: 'bad', set: { tracking: 'individual', targets: 'ranking' } }),
    ],
  },
  mentor: {
    who: 'hale',
    with: 'tim',
    title: '“Why is Zone B 8% slower?”',
    dials: ['tracking'],
    text: () => 'Tim spent the morning teaching Ana, the new hire, so his zone picked less. Mr. Hale, your boss at head office, emails: “Why is Zone B 8% slower this week?”',
    choices: () => [
      c('count', 'Reply: training is part of the job', { output: 2, trust: 3, health: 1 }, 'By Thursday, Ana is up to speed and Zone B is ahead.', 'Helping coworkers is real work.'),
      c('stop', 'Tell Tim to stop training', { output: 2, trust: -4, safety: -4 }, 'Ana learns by trial and error. A robot nearly hits her.', 'Cutting training moves the cost to safety.', { tone: 'bad' }),
      c('defend', 'Pull Tim’s numbers to defend him', { privacy: -5, trust: -2 }, 'To prove Tim isn’t slow, you start a file on Tim.', 'Even a friendly file on one person can be misused later.', { rule: 1, tone: 'bad', flag: 'paperProfile' }),
    ],
  },

  nearmiss: {
    who: 'priya',
    with: 'priya',
    title: 'A robot moved while Priya was unloading it',
    dials: ['incident'],
    text: () => 'A robot drove away while Priya was still unloading it. She hit the emergency stop and reported it. Dana thinks Priya was just too slow: “Send me her whole shift history. I want to see her speed.”',
    choices: (s) => {
      const close = c('close', 'Close it. Nobody got hurt', { safety: -10, trust: -4 }, 'The bug stays. Next time someone else is unloading.', 'A near-miss is a warning. Ignoring it is a choice.', { rule: 3, tone: 'bad', flag: 'unfixed' });
      if (s.policy.incident === 'staged')
        return [
          c('logs', 'Check the robot’s logs, then ask Priya', { safety: 10, trust: 4 }, 'A sensor told the robot she was done too early. All 12 robots get fixed. Nobody needed her name.', 'This is how the accident exception should work.', { rule: 3, flag: 'patched' }),
          c('override', 'Skip the approval and send Dana her history', { privacy: -10, trust: -12, safety: -6 }, 'Priya gets a meeting about her speed. The robot bug is ignored.', 'A safety rule you skip isn’t a rule.', { rule: 3, tone: 'bad', flag: 'sentHistory' }),
          close,
        ];
      if (s.policy.incident === 'robotOnly')
        return [
          c('logs', 'Use the robot’s logs only', { safety: 5, trust: 4 }, 'The logs show the robot left early, but not why. IT guesses at a fix.', 'Never identifying anyone can leave safety questions open.', { rule: 3, tone: 'mixed', flag: 'halfPatched' }),
          c('ask', 'Ask Priya what happened, if she’s willing', { safety: 8, trust: 5 }, 'Priya explains. The bug is found and fixed.', 'Asking works, but only when people trust you enough to help.', { rule: 3, flag: 'patched' }),
          c('send', 'Make an exception: pull her history', { privacy: -8, trust: -8, safety: 2 }, 'Priya gets a meeting about her speed. The bug gets half a look.', 'Without a proper exception, people just break the rule.', { rule: 3, tone: 'bad', flag: 'sentHistory' }),
        ];
      return [
        c('send', 'Send Dana her whole history', { privacy: -8, trust: -10, safety: -6, health: -3 }, 'Priya gets a meeting about her speed. Nobody fixes the robot. Two coworkers stop reporting near-misses.', 'Use a safety report against the person who filed it, and people stop reporting.', { rule: 3, tone: 'bad', flag: 'sentHistory' }),
        c('signal', 'Fix the robot. Keep her history closed', { safety: 9, trust: 3 }, 'A sensor said “done” too early. All 12 robots get fixed.', 'Your policy allowed her history. You didn’t need it.', { rule: 3, flag: 'patched' }),
        close,
      ];
    },
  },

  rush: {
    who: 'hale',
    title: 'Busy season: 30% more orders',
    dials: ['tracking'],
    text: (s) =>
      s.policy.tracking === 'individual'
        ? 'Head office is sending 30% more orders for the busy season. Mr. Hale: “Raise everyone’s target by 15%. The data will show who can’t keep up.”'
        : 'Head office is sending 30% more orders for the busy season. Mr. Hale: “Start tracking everyone by name, just until it’s over. Then we can see who’s slow.”',
    choices: (s) => {
      if (s.policy.tracking === 'individual')
        return [
          c('raise', 'Raise targets by 15%', { output: 6, health: -10, safety: -4, trust: -4 }, 'Orders go out. Three people hurt their wrists.', 'More pressure turns into injuries.', { rule: 1, tone: 'bad', flag: 'pushedHarder' }),
          c('temps', 'Hire temporary workers', { output: 4 }, 'Orders mostly keep up. The tracking stays.', 'Extra hands help, but the pressure is still there.', { tone: 'mixed' }),
          c('zones', 'Switch to team totals and fix routes', { output: 4, privacy: 6, trust: 4 }, 'Better robot routes save more time than pressure did.', 'Team data finds wasted time without naming anyone.', { rule: 1, set: { tracking: 'aggregate' } }),
        ];
      const blind = s.policy.tracking === 'off';
      return [
        c('temporary', 'Turn on tracking by name, “just for now”', { output: 6, privacy: -6, trust: -6 }, 'Speed jumps. By Friday, “just for now” is in next year’s plan.', 'Temporary tracking rarely stays temporary.', { rule: 1, tone: 'bad', set: { tracking: 'individual' }, flag: 'temporary' }),
        blind
          ? c('temps', 'Hire temps and guess where they’re needed', { output: 3 }, 'Half the temps stand around in quiet aisles.', 'No data means guessing, even for simple planning.', { rule: 2, tone: 'mixed' })
          : c('temps', 'Hire temps. Place them using team data', { output: 8 }, 'Temps go where robots wait longest. Orders keep up.', 'Team data is enough to plan staffing.', { rule: 2 }),
        c('ask', 'Ask the workers how to do it', { output: 5, trust: 3, health: -2 }, 'Kofi suggests taking breaks in turns so packing never stops. It works.', 'Workers know where the time gets wasted.'),
      ];
    },
  },

  reid: {
    who: 'lin',
    with: 'tim',
    when: (s) => s.policy.tracking === 'aggregate' && !s.flags.groupSize,
    title: 'The “anonymous” chart isn’t anonymous',
    dials: ['tracking'],
    text: () => 'Your screen shows team totals with no names. But it also shows a total for each robot, and Robot 07 only ever works with Tim. So when Dana says “Robot 07 is our slowest,” everyone knows she means Tim.',
    choices: () => [
      c('fix', 'Only show totals for 5+ people, and rotate robots between workers', { privacy: 5, trust: 2, output: -2 }, 'Small groups are merged into bigger ones, and Robot 07 now works with whoever is free. Its numbers no longer point to anyone.', 'Data with no name can still point to one person.', { rule: 2, flag: 'groupSize' }),
      c('rename', 'Rename the robots', { privacy: -3, trust: -1 }, 'Robot 07 is now “Robot K.” Dana still knows it’s Tim.', 'A new label doesn’t hide who it is.', { rule: 2, tone: 'bad', flag: 'linkable' }),
      c('fine', 'It has no names, so it’s fine', { privacy: -6, trust: -4 }, 'Tim finds out his “anonymous” numbers came up in a meeting.', 'If you can tell who it is, it isn’t anonymous.', { rule: 2, tone: 'bad', flag: 'linkable' }),
    ],
  },
  hr: {
    who: 'rosa',
    with: 'kofi',
    title: 'HR wants to check Kofi’s bathroom trips',
    dials: ['tracking', 'retention'],
    text: (s) =>
      noPeopleData(s)
        ? 'A coworker complained that Kofi takes too many bathroom breaks. Rosa from HR wants his location history. Lin from IT: “We don’t have any. Your policies don’t keep that.”'
        : 'A coworker complained that Kofi takes too many bathroom breaks. Rosa from HR asks: “Can I pull his location history? It shows where he went and when.”',
    choices: (s) =>
      noPeopleData(s)
        ? [
            c('talk', 'Have Rosa just talk to Kofi', { trust: 3 }, 'Kofi has a doctor’s note. Sorted in five minutes.', 'Sometimes asking works better than tracking.', { rule: 1 }),
            c('start', 'Start tracking Kofi from now on', { privacy: -7, trust: -8 }, 'Everyone notices the new tracking tag on Kofi’s badge.', 'Tracking one person over a complaint is still tracking.', { rule: 1, tone: 'bad', flag: 'hrFishing' }),
          ]
        : [
            c('no', 'No. Robot data isn’t for bathroom breaks', { trust: 4, privacy: 2 }, 'Rosa talks to Kofi instead. He has a doctor’s note. Sorted in five minutes.', 'Data collected for robots shouldn’t be used to police people.', { rule: 1 }),
            c('pull', 'Pull his history', { privacy: -8, trust: -8, health: -3 }, 'The report counts 14 trips. It doesn’t show the doctor’s note. Kofi finds out HR has a map of his day.', 'Old data gets used in ways nobody agreed to.', { rule: 1, tone: 'bad', flag: 'hrFishing' }),
            c('week', 'Pull just last week', { privacy: -4, trust: -4 }, 'A smaller file, but the same message: anyone can be checked.', 'A smaller misuse is still misuse.', { rule: 1, tone: 'bad', flag: 'hrFishing' }),
          ],
  },

  firing: {
    who: 'dana',
    with: 'tom',
    when: (s) => s.flags.everIndividual && s.policy.retention !== 'shift',
    title: 'Dana wants to fire Tom',
    dials: ['tracking', 'notice'],
    text: (s) =>
      `Dana shows you a report: Tom is in the slowest 10% of workers this month. “Let’s fire him.” ${s.flags.told || s.policy.notice !== 'none' ? 'Tom knew he was tracked, but never saw his numbers.' : 'Nobody ever told Tom he was being tracked.'} He has a wife and a young kid.`,
    choices: () => [
      c('fire', 'Fire Tom', { output: 2, trust: -14, health: -4 }, 'Tom drives home wondering why nobody told him. Everyone else wonders who’s next.', 'A number with no context isn’t a fair reason.', { rule: 1, tone: 'bad', flag: 'firedTom' }),
      c('context', 'Find out what was going on first', { trust: 5, output: 1 }, 'Tom’s aisle had the jam, and he trained two new hires. He keeps his job.', 'Speed numbers leave out the reasons behind them.', { rule: 1, tone: 'mixed', flag: 'tomContext' }),
      c('rights', 'Show Tom the report. Let him respond', { trust: 9, output: -1 }, 'Tom sees his numbers for the first time and explains them. Dana drops it.', 'Letting people see and appeal turns a firing into a conversation.', { rule: 4, flag: 'tomRights' }),
    ],
  },
  tomask: {
    who: 'tom',
    title: '“Are the robots rating me?”',
    dials: ['notice'],
    text: () => 'Tom heard a rumour: the robots rate everyone, and the slowest 10% get fired. He asks you straight out.',
    choices: (s) =>
      s.policy.notice === 'rights'
        ? [
            c('show', 'Look at his records together', { trust: 4 }, 'There’s no score on Tom, just team totals. He relaxes.', 'Letting people check is what makes them believe you.', { rule: 4, flag: 'tomTold' }),
            c('brush', '“Don’t worry about it.”', { trust: -3 }, 'A week later, Tom checks his records himself.', 'His right to check works even when you don’t help.', { rule: 4, tone: 'mixed', flag: 'tomTold' }),
          ]
        : [
            c('explain', 'Show him exactly what’s recorded', { trust: 4 }, 'Tom tells the others. The rumour dies.', 'If people can’t check, they assume the worst.', { rule: 4, flag: 'tomTold', set: s.policy.notice === 'none' ? { notice: 'notice' } : undefined }),
            c('brush', '“Don’t worry about it.”', { trust: -4, health: -2 }, 'The rumour spreads. People skip breaks, just in case.', 'Feeling watched changes how people work.', { rule: 4, tone: 'bad', flag: 'tomScared' }),
            c('scare', 'Let them believe it. Fear keeps people fast', { output: 3, health: -5, trust: -6 }, 'Fear works for a week. Then people start calling in sick.', 'Fake surveillance does real harm.', { tone: 'bad', flag: 'tomScared' }),
          ],
  },

  leak: {
    who: 'lin',
    when: (s) => s.policy.retention !== 'shift',
    title: 'The robot company leaked our data',
    dials: ['retention'],
    impact: (s) => (s.flags.everIndividual ? { fx: { privacy: -10 }, why: 'Named location data leaked.' } : { fx: { privacy: -4 }, why: 'Old data leaked.' }),
    text: (s) =>
      s.flags.everIndividual
        ? 'The robot company stored our data on a server with no password. Someone copied weeks of it: where every worker went, by name, bathroom trips included.'
        : 'The robot company stored our data on a server with no password. Someone copied weeks of old data. Mostly team totals, plus a few links to names.',
    choices: () => [
      c('tell', 'Tell workers today. Delete old data', { trust: 3, privacy: 4 }, 'An awkward meeting, but workers hear it from you first.', 'Data you don’t keep can’t leak.', { rule: 4, set: { retention: 'shift' } }),
      c('quiet', 'Fix it quietly. Tell no one', { privacy: -2 }, 'Nobody knows. For now.', 'Hiding a leak makes it worse later.', { rule: 4, tone: 'bad', flag: 'hidLeak' }),
      c('vendor', 'Blame the robot company. Keep everything', { trust: -5, privacy: -3 }, 'The press release blames them. The data stays exactly where it was.', 'The real risk was keeping the data.', { rule: 4, tone: 'bad' }),
    ],
  },
  auto: {
    who: 'hale',
    title: '“Let the computer send warnings”',
    dials: ['tracking'],
    text: (s) =>
      `Mr. Hale wants automatic warnings: if a worker is below target three days in a row, the system sends them a written warning by itself. No manager involved.${s.policy.tracking === 'individual' ? '' : ' (This only works if you track everyone by name.)'}`,
    choices: (s) =>
      s.policy.tracking === 'individual'
        ? [
            c('approve', 'Approve it', { output: 4, trust: -8, health: -6 }, 'Monday’s warnings include two people who were training new hires.', 'A computer can’t see why someone was slow.', { rule: 1, tone: 'bad', flag: 'autoWarnings' }),
            c('human', 'A manager checks each one first', { trust: 2, output: 1 }, 'Fewer unfair warnings, but everyone is still scored all day.', 'A human check helps, but the tracking stays.', { rule: 1, tone: 'mixed' }),
            c('refuse', 'No. Robot data isn’t for punishing people', { trust: 6, output: -2 }, 'Hale grumbles. Workers hear about it by lunch.', 'If data can’t be used to punish, there’s no reason to track people.', { rule: 1, set: s.policy.targets === 'ranking' ? { targets: 'fixed' } : undefined }),
          ]
        : [
            c('approve', 'Turn on tracking and auto-warnings', { output: 3, privacy: -8, trust: -10, health: -5 }, 'Every badge gets a tracking tag. Warnings start Monday.', 'Auto-warnings need exactly the tracking our rules ban.', { rule: 1, tone: 'bad', set: { tracking: 'individual' }, flag: 'autoWarnings' }),
            c('refuse', 'No. Robot data isn’t for punishing people', { trust: 3, output: -2 }, 'Hale asks for the team report instead. It answers his real question.', 'Head office needed team numbers, not each person’s.', { rule: 1 }),
          ],
  },

  contradiction: {
    who: 'kofi',
    when: (s) => s.flags.everIndividual || s.policy.incident === 'everything',
    title: 'The data says Kofi wasn’t there',
    dials: ['tracking'],
    text: () => 'Kofi hurt his back catching a box a robot dropped. He filed an injury claim, so he gets paid while he heals. But his location data says he was 20 metres away. Dana: “The data doesn’t lie. Deny the claim.”',
    choices: () => [
      c('deny', 'Trust the data. Deny the claim', { trust: -10, health: -6, safety: -4 }, 'A week later, IT finds the sensors in that aisle are off by 20 metres. Kofi was telling the truth.', 'Data can be wrong. It’s evidence, not the truth.', { tone: 'bad', flag: 'deniedKofi' }),
      c('check', 'Check the sensors and listen to Kofi', { safety: 5, trust: 4, output: -1 }, 'The sensors were off by 20 metres. Kofi’s claim is approved and the sensors get fixed.', 'When the data and a person disagree, check both.'),
    ],
  },
  heat: {
    who: 'ana',
    title: 'It’s 31°C inside',
    dials: ['targets'],
    text: () => 'A heat wave hits. It’s 31°C inside, and Ana looks dizzy at her station.',
    choices: (s) => [
      c('cool', 'Extra water breaks. Pause goals today', { health: 7, output: -3 }, 'Nobody faints. Orders are a little late.', 'Health comes before one afternoon’s numbers.'),
      s.policy.targets === 'ranking'
        ? c('remind', 'Remind people to drink water', { health: -3 }, 'People nod and keep working. The leaderboard doesn’t pause.', 'A reminder can’t beat a ranking.', { tone: 'bad' })
        : c('remind', 'Remind people to drink water', { health: 2 }, 'Most people drink more. Ana still pushes through.', 'Better than nothing, but not as good as a pause.', { tone: 'mixed' }),
      c('push', 'Push through', { output: 3, health: -8, safety: -4 }, 'Ana collapses next to a shelf. Kofi takes her to first aid.', 'Heat makes every other risk worse.', { tone: 'bad' }),
    ],
  },

  reporter: {
    who: 'hale',
    when: (s) => s.flags.hidLeak,
    title: 'A reporter found the leak',
    dials: ['retention'],
    text: () => 'A reporter has the leaked files, and found out you kept the leak quiet. Mr. Hale: “What do we say?”',
    choices: () => [
      c('clean', 'Admit it, apologise, delete old data', { trust: -4, privacy: 4 }, 'The story runs, but it ends with what you fixed.', 'Late honesty beats none.', { rule: 4, tone: 'mixed', set: { retention: 'shift' }, unflag: 'hidLeak' }),
      c('nocomment', '“No comment.”', { trust: -12, privacy: -6 }, 'Workers read the headline on their break.', 'People forgive mistakes more easily than cover-ups.', { rule: 4, tone: 'bad' }),
    ],
  },
  petition: {
    who: 'kofi',
    when: (s) => s.meters.trust < 40,
    title: '60 workers signed a petition',
    text: () => '“Stop tracking us like machines.” Kofi hands you a petition with 60 signatures and asks to meet.',
    choices: () => [
      c('meet', 'Meet them and rewrite the policies together', { trust: 12 }, 'Two hours and a whiteboard. Workers help write the policies.', 'The people being tracked should help make the rules.', { rule: 4, flag: 'cowrote' }),
      c('promise', 'Promise to “look into it”', { trust: -3 }, 'Kofi has heard that before.', 'A promise with no change is just a delay.', { tone: 'bad' }),
      c('warn', 'Warn the organisers to stop', { trust: -15 }, 'Nobody stops. In the US, threatening workers for organising is illegal.', 'Punishing complaints turns them into a fight.', { tone: 'bad' }),
    ],
  },
  committee: {
    who: 'kofi',
    title: 'Kofi wants a data committee',
    dials: ['notice'],
    text: () => 'Kofi suggests a committee of workers and managers. Every month they’d check a log of who looked at worker data, and why.',
    choices: () => [
      c('yes', 'Yes, and give them the access log', { trust: 4, privacy: 3, output: -1 }, 'At the first meeting, one data request gets rejected. People see the rules working.', 'Rules people can check are rules people trust.', { rule: 4, flag: 'committee' }),
      c('later', 'Maybe next year', { trust: -2 }, 'The rules exist on paper. Nobody checks them.', 'Rules nobody checks get ignored.', { rule: 4, tone: 'mixed' }),
    ],
  },
};

function noPeopleData(s) {
  return s.policy.retention === 'shift' || (s.policy.tracking === 'off' && !s.flags.everIndividual);
}

// Lingering effects of earlier decisions, applied at the end of each week.
export const RIPPLES = [
  { flag: 'sentHistory', fx: { safety: -3 }, label: 'People stopped reporting near-misses after Priya’s meeting' },
  { flag: 'patched', fx: { safety: 1 }, label: 'The robot bug Priya reported is fixed' },
  { flag: 'unfixed', fx: { safety: -3 }, label: 'The robot bug Priya reported is still there' },
  { flag: 'skippedTraining', fx: { safety: -2 }, label: 'Some new workers never learned how the robots move' },
  { flag: 'linkable', fx: { privacy: -2 }, label: 'Everyone can still tell whose numbers Robot 07 shows' },
  { flag: 'autoWarnings', fx: { trust: -3, health: -2 }, label: 'Automatic warnings keep coming' },
  { flag: 'firedTom', fx: { trust: -2 }, label: 'People still talk about how Tom was fired' },
];

export const ENDINGS = {
  fair: { title: 'The Fair Shift', kind: 'win', icon: 'trophy', line: 'You won. You found the balance.', story: 'Orders went out, accidents got fixed, and nobody’s breaks ended up in a file. Your policies will keep protecting workers after you leave.' },
  fragile: { title: 'Good Manager, Weak Policies', kind: 'near', icon: 'ribbon', line: 'So close. Your choices worked, but your policies didn’t.', story: 'Every meter ended at 50 or more because you made good calls. But your policies still allow things you chose not to do. The next manager might not be so careful.' },
  paper: { title: 'Looks Good on Paper', kind: 'loss', icon: 'chart', line: 'Head office loves the numbers. Workers don’t.', story: 'Orders are high, but workers paid for it with their health, privacy or trust.' },
  blind: { title: 'Flying Blind', kind: 'loss', icon: 'fog', line: 'Nobody is watched, and nothing gets fixed.', story: 'Privacy is safe. But with no useful data, jams keep happening, accidents go unexplained and orders run late.' },
  scraping: { title: 'Barely Made It', kind: 'loss', icon: 'tape', line: 'You survived, but nothing got better.', story: 'You made it through five weeks, but some meters ended below 50.' },
  walkout: { title: 'The Walkout', kind: 'collapse', meter: 'trust', icon: 'sign', line: 'Trust hit 0.', story: 'Monday morning, the floor is empty. Workers won’t come back until the rules change.' },
  burnout: { title: 'Burnout', kind: 'collapse', meter: 'health', icon: 'bandage', line: 'Health hit 0.', story: 'Injuries and sick days pile up. There aren’t enough healthy people left to run a shift.' },
  accident: { title: 'The Accident', kind: 'collapse', meter: 'safety', icon: 'siren', line: 'Safety hit 0.', story: 'The near-misses nobody fixed turned into a real accident. The floor is shut down.' },
  glass: { title: 'Data Scandal', kind: 'collapse', meter: 'privacy', icon: 'eye', line: 'Privacy hit 0.', story: 'Every step and bathroom trip was on file, and now it’s in the news.' },
  replaced: { title: 'Fired by Head Office', kind: 'collapse', meter: 'output', icon: 'box', line: 'Orders hit 0.', story: 'Too many late orders. Head office replaces you on Monday.' },
};
export const ENDING_ORDER = ['fair', 'fragile', 'paper', 'blind', 'scraping', 'walkout', 'burnout', 'accident', 'glass', 'replaced'];
export const ENDING_HINTS = {
  fair: 'All meters at 50+ and policies that pass all 4 rules.',
  fragile: 'All meters at 50+, but policies that miss a rule.',
  paper: 'High orders, unhappy workers.',
  blind: 'Protect privacy so much the warehouse can’t learn anything.',
  scraping: 'Survive 5 weeks with some meters below 50.',
  walkout: 'Let Trust hit 0.',
  burnout: 'Let Health hit 0.',
  accident: 'Let Safety hit 0.',
  glass: 'Let Privacy hit 0.',
  replaced: 'Let Orders hit 0.',
};
