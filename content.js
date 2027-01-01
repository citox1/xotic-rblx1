/* XOTIC content. This is the file you edit: settings, games, guides, tier lists, codes and FAQs.
   The design and behaviour live in the other files. */
"use strict";

/* =====================================================================
   1. YOUR SETTINGS  (edit these)
   Leave a value as "" to hide it or show "Coming Soon".
   ===================================================================== */
const CONFIG = {
  youtubeUrl: "",          // e.g. "https://www.youtube.com/@yourchannel"
  email: "",               // e.g. "hello@yourdomain.com"
  social: {                // only filled-in links are shown
    Discord: "",
    TikTok: "",
    Instagram: "",
    X: "",
    "Roblox group": ""
  }
};

/* =====================================================================
   2. YOUR CONTENT  (edit these)
   ===================================================================== */
// lastUpdated: use "2027-01-15" only after you have really checked something.
// intro = paragraphs on the hub page. plans = what you intend to publish.
// redeem: fill in steps + source (a link) + checked (date) once verified for that game.
const noRedeem = () => ({ steps:[], source:"", checked:"" });
const GAMES = [
  { id:"jujutsu-zero", name:"Jujutsu Zero", lastUpdated:"", redeem:noRedeem(),
    overview:"The planned home for XOTIC's notes on builds, progression and challenge runs.",
    intro:["XOTIC's Jujutsu Zero coverage will start with the questions that matter in your first few sessions: what to work on now, what can safely wait, and which choices deserve a second thought before you commit to them.",
      "From there, the hub is meant to grow into build notes and challenge write-ups. We want each one to say what was tested, how it was tested and where it fell short, so you can judge whether the advice suits the way you play."],
    plans:["A starting route for new players","Build notes that explain the trade-offs","Challenge attempts, including the ones that fail"] },
  { id:"blox-fruits", name:"Blox Fruits", lastUpdated:"", redeem:noRedeem(),
    overview:"The planned home for XOTIC's routes, fruit experiments and challenge runs.",
    intro:["Good Blox Fruits advice depends heavily on where you are in the game. A tip that helps a veteran can be useless, or expensive, for someone who joined last week, so this hub will say who each guide is written for.",
      "Expect route notes, side-by-side experiments and challenge runs with their rules stated up front. Game facts will appear once they have a source and a date attached."],
    plans:["Progression routes labeled by stage","Side-by-side fruit experiments","Challenge runs with clear rules"] },
  { id:"anime-expeditions", name:"Anime Expeditions", lastUpdated:"", redeem:noRedeem(),
    overview:"The planned home for XOTIC's team ideas and stage walkthroughs.",
    intro:["A strong team is easier to copy than to understand. Our aim for Anime Expeditions is to explain what each slot in a lineup is doing, so you can swap in what you own instead of chasing someone else's collection.",
      "Stage walkthroughs will sit alongside those team notes. Where a clear depends on something rare, we intend to say so plainly and look for a more accessible option."],
    plans:["Team ideas explained slot by slot","Stage walkthroughs","Lower-cost alternatives where they exist"] },
  { id:"slayer-2", name:"Slayer 2", lastUpdated:"", redeem:noRedeem(),
    overview:"The planned home for XOTIC's progression notes and boss attempts.",
    intro:["This hub is for players who want to know why an attempt went wrong. The plan is to pair progression notes with boss runs that show the mistakes as clearly as the eventual win.",
      "We'd rather publish a short, checked note than a long one built on guesses. Until something has been confirmed, you'll find it marked as a placeholder."],
    plans:["Progression checklists","Boss attempt breakdowns","Notes on what changed after updates, with sources"] },
  { id:"broken-blade", name:"Broken Blade", lastUpdated:"", redeem:noRedeem(),
    overview:"The planned home for XOTIC's first impressions and practice drills.",
    intro:["We're starting Broken Blade from the beginning, and the coverage should reflect that. First impressions will be presented as impressions: what felt clear, what was confusing and what we'd try next.",
      "Practice drills will follow. Each one should target a single habit and be short enough to repeat before a normal session."],
    plans:["Honest first impressions","Short practice drills","A beginner checklist once facts are confirmed"] }
];

/* A guide is "verified" only with status:"verified" AND a date AND sources.
   Any section you leave empty is simply not shown. Reading time is calculated. */
const GUIDES = [
  { slug:"first-hour", game:"jujutsu-zero", category:"Beginner", status:"demo", updated:"", sources:[],
    title:"Plan your first hour in a new game",
    summary:"A calm routine for learning a game before you start chasing its rewards.",
    intro:["The first hour of a new game is noisy. Menus compete for attention, other players are already doing things you don't understand, and it's tempting to follow whoever looks busiest.",
      "A loose plan fixes most of that. You don't need a route or a spreadsheet, only an order for your attention: controls first, then goals, then rewards."],
    how:[["Why the opening feels harder than it is", "A new game asks you to learn controls, menus, goals and etiquette at the same moment. Each one is manageable. Together they feel like too much, and the usual response is to click through everything and copy the nearest player. That gets you moving, but it leaves you unable to explain what you just did or repeat it later."], ["Attention is the thing to budget", "Give each part of the hour one job. The first stretch is for controls, when nothing is at stake. The middle is for one objective. The last few minutes are for notes. You will still get distracted, which is fine, because you'll have something to return to."], ["Curiosity still has a place", "A plan shouldn't stop you wandering. If something interesting appears, add it to your notes as a later goal. You keep the discovery without abandoning what you were doing."]],
    requirements:["About an hour without rushing","Somewhere to take short notes, on paper or your phone","No purchases"],
    steps:[["Check the settings","Look for camera sensitivity, control bindings and graphics options. Lower the graphics if movement stutters."],
      ["Learn the basic actions","In a safe spot, practise moving, turning the camera and using whatever attack or defence you start with."],
      ["Find the built-in help","Look for a tutorial, quest log, help menu or information board. Note anything you don't understand yet."],
      ["Pick one goal","Choose something small and visible, such as finishing the first quest line."],
      ["Review before leaving","Write down where you got to and the next thing you'd try."]],
    tips:["Read a prompt fully before closing it.","Hold on to rare currency until you know what it does.","Watch experienced players, but ask why they do something before copying it."],
    mistakes:["Spending starter resources in the first few minutes","Following several goals at once","Assuming a video about an older version still applies"],
    faq:[["Should I follow a video from the start?","You can, but try ten minutes on your own first. Instructions make more sense once you recognise what they refer to."],
      ["What if the game has no tutorial?","Work from small experiments: try one control or menu at a time and write down what it did."],["What should my notes include?", "Where your objective is, what you tried, what worked and one question you still have. Four short lines are enough."], ["Should I join other players immediately?", "If playing together is the point for you, do. Tell them you're new and ask them to explain, not just to carry you."]],
    conclusion:["A good first hour ends with you knowing how to control your character and what you want to do next. Everything else can wait for the second.","Next session, read your notes before you touch anything. Two minutes of reminding yourself is cheaper than relearning, and it turns separate visits into steady progress."] },

  { slug:"practice-loop", game:"blox-fruits", category:"Combat", status:"demo", updated:"", sources:[],
    title:"A practice loop for harder fights",
    summary:"Improve one habit at a time instead of replaying the same mistake.",
    intro:["Losing a fight several times in a row usually produces one of two reactions: trying harder in exactly the same way, or changing everything at once. Neither tells you much.",
      "A practice loop is a slower, more useful alternative. You observe, change one thing, test it and write down the result."],
    how:[["Separate the result from the cause", "Winning or losing is the result. The cause is something smaller: standing too close, attacking during a warning, running out of healing early. A loop works because it moves your attention from the first to the second."], ["One variable, several tries", "Changing one thing keeps the comparison honest. Repeating it protects you from luck, since a single good run can happen with a bad idea and a single bad run can happen with a good one."], ["Build up in pieces", "A long fight is a chain of short ones. If only the final stretch gives you trouble, note what state you usually arrive in. The real fix may be earlier, such as saving a recovery option you've been spending out of habit."]],
    requirements:["A fight you can retry","A setup you can keep the same between attempts","A few minutes to note what happened"],
    steps:[["Survive and watch","Spend one or two attempts staying alive. Look for warnings before attacks: a movement, a sound or a marker."],
      ["Name the failure","Finish this sentence: I lost because. Keep it specific, such as dodging too early."],
      ["Change one thing","Adjust distance, timing or equipment, and leave the rest alone."],
      ["Run it three times","Compare how far you got each time, not only whether you won."],
      ["Keep or revert","If the change helped more than once, keep it and move to the next problem."]],
    tips:["Record a clip if you can't tell what hit you.","Lower camera shake or effects if the game offers the setting.","Stop while you're still thinking clearly."],
    mistakes:["Changing build and strategy between every attempt","Blaming lag without checking your connection","Practising only the part you're already good at"],
    faq:[["How long should a session be?","Short enough that you're still noticing things. When you start pressing buttons out of frustration, take a break."],
      ["What if nothing improves?","Recheck your explanation for the loss. You may be fixing the wrong problem, or you may need more progression first."],["Should I watch someone else clear it first?", "It helps once you've made a few attempts. You'll know which moment you're looking for and can see what they do differently there."], ["How do I know it's time to stop for the day?", "If you can no longer say why the last attempt failed, you've stopped collecting information."]],
    conclusion:["Progress in a hard fight is often visible before the win arrives. Surviving longer, or losing for a new reason, both count.","Keep the note that describes your winning setup, including the date. When the fight changes or you return weeks later, you'll have a starting point instead of a memory."] },

  { slug:"team-roles", game:"anime-expeditions", category:"Strategy", status:"demo", updated:"", sources:[],
    title:"Thinking in team roles",
    summary:"Compare lineups by the jobs they cover, whatever the units are called.",
    intro:["It's easy to build a team out of your highest numbers. It's also a common way to end up with five members that are good at the same thing.",
      "Thinking in roles gives you a different question to ask: which job is nobody doing?"],
    how:[["Jobs before names", "A role describes what a team member does for the run. Damage removes threats. Control buys time. Support makes others better or keeps them going. Economy, where a game has it, pays for the rest. One member can do more than one of these, but it helps to name the job you rely on it for."], ["Coverage is about timing as well", "A team can own every role on paper and still fail because one arrives too late. Watch the run from the start and note when each job actually begins to happen."], ["Diagnose before you replace", "If enemies slip past, the problem could be damage, range, placement or slowing. Changing position is free, so try that before swapping a member out or spending on upgrades."]],
    requirements:["A list of what you currently own","Each option's in-game description","One stage you can replay"],
    steps:[["List your options","Write down what you can use today, not what you hope to get."],
      ["Assign a main job","Give each one a single role: damage, control, support or economy, adjusting the list to fit the game."],
      ["Find the gap","Notice which job is empty or covered only weakly."],
      ["Swap one member","Change one slot and keep the others."],
      ["Replay the same stage","Compare where the run struggled before and after."]],
    tips:["Note the moment a run starts to fall apart. It often points to the missing role.","An accessible replacement you understand can beat a rare one you don't."],
    mistakes:["Judging by damage numbers alone","Copying a lineup without its upgrades or timing","Changing several slots before testing"],
    faq:[["Do I need one of every role?","No. Some content rewards a narrow focus. Use roles to spot problems, not as a fixed formula."],
      ["What if I can't fill a role?","Change the order or placement of what you have, and note it as a priority for later."],["Is a team of rare options always stronger?", "Not necessarily. Cost, upgrades and how the roles fit together all matter, and you should test rather than assume."], ["How do I explain my team to someone else?", "List each member, its job and one replacement. That tells them what to preserve when they copy the idea."]],
    conclusion:["Once you can say what each slot is for, changing your team stops being guesswork.","Keep one dependable lineup and experiment with a second. You'll always have something that works while you learn what else can."] },

  { slug:"resource-budget", game:"slayer-2", category:"Progression", status:"demo", updated:"", sources:[],
    title:"Spending resources without regret",
    summary:"Questions to answer before you use something you can't easily get back.",
    intro:["Regret usually comes from spending quickly: an item looked useful, the button was right there, and the better use turned up the next day.",
      "A short pause is the whole method. Find out what the spend does, what else it could buy and how hard it would be to replace."],
    how:[["Sort by how hard it is to replace", "Think in three groups. Easy resources come back through normal play. Slow ones need planning. Unknown ones are those you don't yet know how to earn again, and they deserve the most care."], ["Count the cost of waiting too", "Holding everything forever isn't a strategy. An upgrade that helps in every session pays you back each time you play, while an unused stockpile does nothing."], ["Real money needs a higher bar", "Before spending Robux, check exactly what you receive and whether it is permanent. If the account or the payment method isn't yours, ask first."]],
    requirements:["The in-game description of the item or upgrade","A rough idea of how you earned the resource","Your current goal"],
    steps:[["Read the whole description","Check for limits, expiry and whether the change can be reversed."],
      ["List the alternatives","Note what else the same resource could be used for."],
      ["Estimate replacement time","If you can't estimate it, treat the resource as rare."],
      ["Match it to your goal","Spend when it moves you towards what you're working on now."]],
    tips:["Look for the date on any advice. An update can change what is worth buying.","Sleep on large decisions."],
    mistakes:["Spending because a timer or notification made it feel urgent","Trusting an undated ranking","Spending Robux without the account owner's permission"],
    faq:[["Is saving always better?","No. An upgrade you use every session can be worth buying early. The aim is to choose on purpose."],["What if I've already spent badly?", "Note what happened and carry on. Most mistakes slow you down without ending anything."], ["How do I judge advice about what to buy?", "Look for a date, the writer's level and the goal they had in mind. Advice for a different goal can be right and still wrong for you."]],
    conclusion:["You won't get every decision right. You can make sure the expensive ones were considered.","Write your current goal at the top of your notes. Most spending questions answer themselves when you can see it."] },

  { slug:"testing-notes", game:"broken-blade", category:"Strategy", status:"demo", updated:"", sources:[],
    title:"Test it before you recommend it",
    summary:"How to turn a first impression into advice someone else can use.",
    intro:["Saying something feels strong is a fine start. It isn't yet a recommendation, because nobody else knows what you compared it with or how you used it.","The difference matters because other people act on recommendations. They spend time, and sometimes currency, on the strength of what you said."],
    how:[["Turn the feeling into a question", "Feeling strong could mean faster, safer, easier or simply more fun. Choose which one you mean. Each needs a different thing to be measured."], ["Record more than the winner", "Time taken, how often you failed and what nearly went wrong all help a reader decide. Two options can finish equally often while one demands far more concentration."], ["Separate what you saw from what you think", "Write observations first and your conclusion after them. A reader can then accept your results and still reach a different verdict for their own situation."]],
    requirements:["Two options to compare","One repeatable task","A simple table with a row for each attempt"],
    steps:[["Write the question","For example: which option clears this task more consistently for me?"],
      ["Fix the conditions","Use the same task, level and support for both."],
      ["Alternate attempts","Switching back and forth stops practice from favouring whichever you tried second."],
      ["State the limits","Say how many attempts you made and what you didn't test."]],
    tips:["Keep the bad runs in your notes.","Date everything."],
    mistakes:["Calling something the best after one session","Leaving out your level or equipment"],
    faq:[["How many attempts are enough?","There's no magic number. Run more when results are close, and always say how many you did."],["What if I only own one of the options?", "Describe it as experience with that one option. Don't rank it against something you haven't used."], ["Should I update old notes?", "Yes. Add a new dated entry and keep the old one, so the change is visible."]],
    conclusion:["Advice with its limits attached is more useful than a confident verdict with none.","When you publish, lead with the conclusion, then show how you got it. Readers in a hurry get the answer, and careful ones can check your work."] },

  { slug:"account-safety", game:"roblox", category:"Safety", status:"verified", updated:"2026-12-31",
    sources:[
      {title:"Roblox Help: Keep Your Account Safe", url:"https://en.help.roblox.com/hc/en-us/articles/203313380-Keep-Your-Account-Safe"},
      {title:"Roblox Help: Add 2-Step Verification to Your Account", url:"https://en.help.roblox.com/hc/en-us/articles/212459863-Add-2-Step-Verification-to-Your-Account"},
      {title:"Roblox Help: Free Robux or Subscription Generators", url:"https://en.help.roblox.com/hc/en-us/articles/204262550-Free-Robux-or-Subscription-Generators"}],
    title:"Keep your Roblox account safe",
    summary:"Set up 2-Step Verification and recognise the tricks built around free rewards.",
    intro:["An account holds your items, your Robux and your progress, which is why people try to take it. Many attempts don't involve clever hacking at all. They ask you to hand over the key.",
      "Ten minutes of setup closes off much of that risk."],
    how:["2-Step Verification asks for a second check when someone signs in with your password. Roblox lists email codes, authenticator apps, security keys and approval from a second device, with one method active at a time. It recommends the authenticator app.",
      "It doesn't cover every route in. Roblox notes that signing in with a passkey, and in some cases an emailed one-time code, bypasses 2-Step Verification, so protect your email account and devices too.",["Where the risk usually comes from", "A thief needs a way in: your password, a code, a cookie or a session on your device. Messages offering free items, pages that copy a login screen and downloads that promise extra features are all ways of asking for one of those."], ["If something has already happened", "Change your password from a device you trust, secure the email address on the account and turn on 2-Step Verification. Then follow Roblox's account recovery guidance or contact Roblox Support."]],
    requirements:["A verified email address on your Roblox account","For the authenticator method, an app such as Google Authenticator, Microsoft Authenticator, Duo or Authy","A safe place for backup codes"],
    steps:[["Verify your email","Add your own email address in account settings and confirm it. Don't add someone else's."],
      ["Open the Security tab","Go to account settings (the gear on the website; in the mobile app, the three dots and then the gear), then choose Security."],
      ["Turn on 2-Step Verification","Pick a method and follow the prompts."],
      ["Save your backup codes","They are shown once and each works once. Without enough ways to recover, you may be locked out."],
      ["Use a unique password","Don't reuse one from another site."]],
    tips:["Enter login details only on roblox.com or the official Roblox apps.","Log out on shared computers.","If a sign-in approval appears that you didn't start, deny it and change your password.","If you're young or unsure, set this up with a parent or trusted adult."],
    mistakes:["Sharing a password, cookie, verification code or backup code with anyone","Installing a browser extension that claims to add Roblox features. Roblox says it doesn't publish any","Screen sharing while signing in or viewing account details","Trusting a free Robux generator"],
    faq:[["Will Roblox staff ask for my password?","No. Roblox says its employees will never ask for it."],
      ["Are free Robux generators real?","No. Roblox calls these offers scams designed to steal accounts, information or items. Report them with Report Abuse."],
      ["An experience is asking for my login. What now?","Leave it and report it."]],
    conclusion:["Turn on the second check, keep your codes to yourself and treat urgency or free rewards as reasons to slow down."] },

  { slug:"record-clip", game:"blox-fruits", category:"Creator", status:"demo", updated:"", sources:[],
    title:"Turn a session into a short video",
    summary:"Decide what the clip is about before you press record.",
    intro:["Hours of footage don't make a video. A short clip works when a viewer understands, almost at once, what they're watching and why they should stay."],
    how:[["The viewer arrives with no context", "You know what led to the moment. They don't. Give them just enough, such as the goal or the stakes in a single caption, then let the footage do the rest."], ["Editing is mostly removal", "Every second should show something new or set up what comes next. Walking, menus and a fourth near-identical attempt rarely do either."], ["Honesty keeps people watching twice", "A title and opening shot make a promise. Deliver it. If a moment was staged or took many attempts, don't present it as a lucky first try."]],
    requirements:["A screen or game recorder","Basic trimming software","Permission from a parent or guardian if you need it to post online"],
    steps:[["Write one sentence","Describe what the viewer will get."],
      ["Record with room to spare","Capture a few seconds before and after the moment."],
      ["Open on the payoff","Show the most interesting second early, then explain it."],
      ["Cut the waiting","Remove menus, walking and repeated attempts that add nothing."],
      ["Check the screen","Hide chat, names and anything personal before uploading."]],
    tips:["Make captions large enough to read on a phone.","Watch it once with the sound off."],
    mistakes:["A long introduction","A title that promises something the clip doesn't show","Using music you don't have permission to use"],
    faq:[["How long should it be?","As long as the idea needs. If a section can go without confusing anyone, cut it."],["Do I need expensive software?", "No. Start with a basic recorder and editor you already have access to, and learn to cut well."], ["Who should check it before upload?", "If you're young, a parent or guardian. Follow the rules of the platform you post to, including its age requirements."]],
    conclusion:["Make one clear clip, see where your own attention drifts, and fix that in the next.","Save the project file and your one-sentence idea. Comparing them after a few uploads shows you which kinds of moment you tell best."] }
];

/* ---------------- Tier lists ---------------- */
const TIER_NOTE = {
  S:"The strongest fit for all three criteria. An S placement should be hard to argue against within the list's stated conditions, though it still isn't the right pick for every player.",
  A:"Excellent, with one clear cost. These can match the top tier when that cost doesn't matter to you.",
  B:"Dependable. Nothing here needs special conditions, and nothing stands far above the alternatives.",
  C:"Situational. Worth using when you know the situation it suits and can expect to meet it.",
  D:"Hard to justify under these criteria. That is a statement about the criteria, not a rule against enjoying it."
};
// Demonstration entries: the names are fictional.
const SAMPLE_ENTRIES = [
  ["S","Aurora","Does well on all three sample criteria.","In this example, Aurora is the pick that asks the least of the player and still helps the whole team.",["Easy to learn","Steady results","Useful in most lineups"],["Little room for advanced tricks"]],
  ["A","Eclipse","Very consistent once learned.","Eclipse shows how a high ceiling and a slower start can keep an entry just outside the top.",["Reliable after practice","Rewards good timing"],["Harder for beginners"]],
  ["A","Halo","Great with a team, weaker alone.","Halo's placement depends on having partners. A solo ranking could reasonably put it lower.",["Strong team value","Simple to use"],["Limited when playing alone"]],
  ["B","Vector","A dependable middle option.","Vector is what you use while working towards something higher, and there's nothing wrong with keeping it.",["No major weak point","Works from the start"],["Rarely the best answer"]],
  ["C","Ash","Good in one situation.","Ash is included to show a specialist. A real entry should name the situation and how it was tested.",["Excels at its niche"],["Poor general choice","Needs planning"]],
  ["D","Static","Outclassed under these criteria.","A real D placement should say what would have to change for the entry to move up.",["May suit a self-imposed challenge"],["Inconsistent","Adds little to a team"]]
];
const makeTierList = (game, title, noun) => ({
  id: game + "-sample", game, title, status:"demo", updated:"",
  criteria:"Sample criteria: ease of use, consistency and team value.",
  intro:[`This page shows how an XOTIC ${noun.toLowerCase()} ranking will be laid out. The six names are fictional, so use it to judge the format and not to make a choice in game.`,
    "A finished list will state the game version it was tested on, then explain each placement well enough for you to disagree with it."],
  measures:[["Ease of use","How quickly a typical player can get a reasonable result."],["Consistency","How often it performs as expected across repeated attempts."],["Team value","What it adds for the people or units around it."]],
  limits:["No real testing sits behind these placements.","A single ranking can't reflect every level, mode or play style.","Updates can change a real ranking, so always check its date."],
  entries: SAMPLE_ENTRIES.map(([tier,name,...rest]) => [tier, noun+" "+name, ...rest])
});
const TIERLISTS = [
  makeTierList("jujutsu-zero","Technique ranking layout","Technique"),
  makeTierList("blox-fruits","Fruit ranking layout","Fruit"),
  makeTierList("anime-expeditions","Unit ranking layout","Unit"),
  makeTierList("slayer-2","Style ranking layout","Style"),
  makeTierList("broken-blade","Loadout ranking layout","Loadout")
];

/* ---------------- Codes ----------------
   status: "working", "expired" or "unverified".  checked: "" until you test it.
   For a real code, set sample:false. */
const CODES = [
  { game:"jujutsu-zero",      code:"SAMPLE-JZ-ONE", reward:"Example reward", status:"working",    checked:"", sample:true },
  { game:"jujutsu-zero",      code:"SAMPLE-JZ-OLD", reward:"Example reward", status:"expired",    checked:"", sample:true },
  { game:"blox-fruits",       code:"SAMPLE-BF-ONE", reward:"Example reward", status:"working",    checked:"", sample:true },
  { game:"blox-fruits",       code:"SAMPLE-BF-NEW", reward:"Example reward", status:"unverified", checked:"", sample:true },
  { game:"anime-expeditions", code:"SAMPLE-AE-NEW", reward:"Example reward", status:"unverified", checked:"", sample:true },
  { game:"slayer-2",          code:"SAMPLE-S2-OLD", reward:"Example reward", status:"expired",    checked:"", sample:true }
];

/* ---------------- FAQ ----------------
   short = what Ask Xotic replies with.  full = paragraphs on the FAQ page. */
const hasSocial = () => Object.values(CONFIG.social).some(Boolean);
const faq = (id, q, short, ...more) => ({ id, q, short, full:[short, ...more] });
const FAQS = [
  faq("who","Who is XOTIC?","XOTIC is an upcoming Roblox gaming creator, with this site as its written home.",
    "The focus is entertaining gameplay, useful guides, creative challenges and memorable sessions. The channel and the publication are both at the start, so you won't find claims here about a history we don't have."),
  faq("games","What games will XOTIC cover?","The final lineup hasn't been announced.",
    "Jujutsu Zero, Blox Fruits, Anime Expeditions, Slayer 2 and Broken Blade appear as example hubs. They show how coverage will be organised and aren't a promised schedule."),
  faq("launch","When will the YouTube channel launch?", CONFIG.youtubeUrl ? "The channel is linked from this site. Use the Watch XOTIC button." : "No launch date has been announced yet.",
    "Official news will appear here. Treat a date you see elsewhere with caution unless XOTIC has published it."),
  faq("updates","How often will guides be updated?","No update schedule has been promised.",
    "Where a guide has been checked against sources, it shows the date of that check. An undated demo article should be read as general advice, not as current game information."),
  faq("real","Are the codes and rankings on this site real?","Anything marked sample or demo is made up to show the layout.",
    "Sample codes won't redeem and demo rankings use fictional names. A guide is marked verified only when it lists its sources and the date they were checked."),
  faq("join","How can I join the community?", hasSocial() ? "Use the official links on the Community page." : "Official community links haven't been published yet.",
    "When they exist, the Community page is where you'll find them. Don't share account details with anyone who says they represent XOTIC."),
  faq("suggest","How can I suggest a guide?", CONFIG.email ? "Email your idea to " + CONFIG.email + "." : "A contact address hasn't been published yet. It will appear on the Contact page.",
    "A helpful suggestion names the game, describes where you're stuck and says what you've already tried."),
  faq("official","Is XOTIC connected to Roblox?","No. XOTIC is an independent fan project.",
    "It isn't affiliated with or endorsed by Roblox Corporation or any game developer. Game names belong to their owners.")
];

