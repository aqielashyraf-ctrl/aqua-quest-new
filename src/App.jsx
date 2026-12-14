import React, { useEffect, useMemo, useState } from "react";
import { Fish, Waves, Trophy, Users, Leaf, FlaskConical, Search, Volume2, ArrowLeft, RotateCcw, Sparkles, ShieldCheck, Clock3, Crown, Copy, LogIn, Plus, CheckCircle2 } from "lucide-react";
import { db, firebaseReady, getPlayerId } from "./firebase";
import { ref, get, set, update, onValue, runTransaction } from "firebase/database";

const MODES = [
  { id: "detective", title: "Fish Detective", subtitle: "Spot the clues. Identify the fish.", icon: Search, color: "violet", tag: "IDENTIFY" },
  { id: "rescue", title: "Aquarium Rescue", subtitle: "Choose the safest action for fish.", icon: Leaf, color: "green", tag: "PROTECT" },
  { id: "master", title: "Fish Master Challenge", subtitle: "Beat the clock and build a streak.", icon: Trophy, color: "gold", tag: "CHALLENGE" },
  { id: "lab", title: "Breeding Lab", subtitle: "Learn how captive-bred fish are raised.", icon: FlaskConical, color: "blue", tag: "DISCOVER" }
];

const BASE_QUESTIONS = {
  detective: [
    { q: "A fish was born and raised in a controlled aquarium facility. How is it classified?", a: ["Wild-caught", "Captive-bred", "Reef-collected"], correct: 1, why: "Captive-bred fish are produced and raised in managed breeding facilities." },
    { q: "Which clue may suggest a fish is wild-caught?", a: ["Its origin is documented as a natural habitat", "It was bred in a hatchery", "It was raised for generations in tanks"], correct: 0, why: "Wild-caught means the fish was collected from its natural habitat. Ask for reliable origin records." },
    { q: "Can appearance alone always prove whether a fish is wild-caught or captive-bred?", a: ["Yes, always", "No, origin records are important", "Only the colour proves it"], correct: 1, why: "Appearance is not reliable proof. Traceability and supplier records are important." },
    { q: "What does 'captive-bred' mean?", a: ["Caught in a river", "Born and raised under human care", "Moved from one ocean to another"], correct: 1, why: "Captive-bred fish are bred and raised under human care." },
    { q: "Which question should a responsible buyer ask a seller?", a: ["What is the fish's documented source?", "Can I take it without a bag?", "Can I release it into a local river?"], correct: 0, why: "Ask sellers for clear, verifiable information about the fish's source." }
  ],
  rescue: [
    { q: "A friend wants to release an unwanted aquarium fish into a nearby river. What should you advise?", a: ["Release it at night", "Never release aquarium fish; seek a responsible rehoming option", "Move it to a pond"], correct: 1, why: "Released aquarium fish can harm local ecosystems. Contact an aquarium shop or responsible rehoming group." },
    { q: "A new fish is being added to an established aquarium. What is a safer first step?", a: ["Quarantine and observe it", "Add it immediately", "Stop feeding all fish"], correct: 0, why: "Quarantine helps observe new arrivals and reduce the spread of disease." },
    { q: "What is a good sign of responsible fish keeping?", a: ["Suitable tank size and water quality", "Keeping as many fish as possible", "Changing all water randomly"], correct: 0, why: "Appropriate space, filtration and stable water conditions support fish welfare." },
    { q: "A seller cannot explain where a fish came from. What is the best response?", a: ["Buy it anyway", "Ask for traceable sourcing information before buying", "Assume it is captive-bred"], correct: 1, why: "Responsible purchasing depends on transparent, verifiable sourcing." },
    { q: "Why should aquarium water and animals never be dumped into natural waterways?", a: ["It can spread organisms or disease", "It makes fish grow faster", "It improves river colour"], correct: 0, why: "Aquarium releases can introduce non-native species, parasites or pathogens." }
  ],
  master: [
    { q: "Which term describes fish collected from their natural environment?", a: ["Captive-bred", "Wild-caught", "Hatchery-raised"], correct: 1, why: "Wild-caught fish are collected from natural habitats." },
    { q: "Which record helps buyers check a fish's origin?", a: ["Traceability or supplier documentation", "The colour of its bag", "The shop's music playlist"], correct: 0, why: "Documentation helps verify where fish came from." },
    { q: "What is one possible benefit of captive-breeding ornamental fish?", a: ["It can reduce collection pressure on wild populations", "It guarantees zero environmental impact", "It means care is unnecessary"], correct: 0, why: "Responsible captive-breeding can reduce demand for wild collection, though good welfare standards still matter." },
    { q: "Does captive-bred automatically mean the fish was raised responsibly?", a: ["Yes, always", "No, husbandry and welfare still matter", "Only if it is brightly coloured"], correct: 1, why: "Captive-bred fish still need good water quality, space, nutrition and care." },
    { q: "What is the most responsible way to choose an ornamental fish?", a: ["Choose only the cheapest", "Check source, health and care requirements", "Choose the rarest fish"], correct: 1, why: "Consider traceable sourcing, health, suitability and long-term care." }
  ],
  lab: [
    { q: "What is a hatchery?", a: ["A facility where aquatic animals are bred and raised", "A natural coral reef", "A fish transport bag"], correct: 0, why: "Hatcheries provide controlled conditions for breeding and early rearing." },
    { q: "Why do breeders monitor water quality?", a: ["To support fish health and development", "To change fish species", "To make fish wild-caught"], correct: 0, why: "Stable, suitable water conditions are essential for fish health." },
    { q: "What is selective breeding?", a: ["Choosing parent fish for desired inherited traits", "Catching fish with a net", "Releasing fish into a river"], correct: 0, why: "Selective breeding involves choosing broodstock for traits across generations." },
    { q: "Which statement about captive-bred fish is correct?", a: ["They are born and raised under human care", "They are always found in coral reefs", "They never need acclimatisation"], correct: 0, why: "Captive-bred describes their origin, not a guarantee that no care is needed." },
    { q: "What should a responsible breeder prioritise?", a: ["Fish health, welfare and suitable conditions", "Maximum production at any cost", "Releasing extra fish into waterways"], correct: 0, why: "Good breeding practices put health and welfare first." }
  ]
};


const EXTRA_QUESTIONS = {
  detective: {
    easy: [
      { q: "Which source is most useful for checking whether a fish was captive-bred?", a: ["A seller's guess", "A hatchery or supplier record", "Its tank colour"], correct: 1, why: "Reliable records help trace a fish's origin." },
      { q: "A fish collected from a lake is usually described as…", a: ["Wild-caught", "Captive-bred", "Hatchery-born"], correct: 0, why: "Wild-caught fish come from natural habitats." },
      { q: "What does a clear supply-chain record help show?", a: ["The fish's journey and source", "The fish's favourite food", "The aquarium's colour"], correct: 0, why: "Traceability records help buyers check origin." },
      { q: "Where are captive-bred ornamental fish produced?", a: ["In a hatchery or breeding facility", "Only in the open sea", "In a fishing market"], correct: 0, why: "Captive-bred fish are produced under managed care." },
      { q: "What should you do if a fish's origin is unclear?", a: ["Assume it is captive-bred", "Ask for reliable proof", "Ignore the question"], correct: 1, why: "Ask for clear, verifiable sourcing information." }
    ],
    medium: [
      { q: "A seller provides a farm name but no records linking the fish to that farm. What is the best conclusion?", a: ["The origin is fully verified", "More traceability evidence is needed", "The fish must be wild-caught"], correct: 1, why: "A farm name alone may not prove the origin of a particular shipment." },
      { q: "Why can two fish of the same species have different origins?", a: ["One may be collected and the other bred", "Their colours decide their origin", "Their size always decides their origin"], correct: 0, why: "Species identity does not determine whether an individual fish was wild-caught or captive-bred." },
      { q: "Which evidence is strongest when checking a shipment's origin?", a: ["A verbal promise only", "Consistent supplier and shipment documentation", "A social media photo"], correct: 1, why: "Consistent documentation is more useful for tracing a shipment." },
      { q: "Why should buyers be careful with labels such as 'tank-raised'?", a: ["The term may not explain the full life history", "It always means wild-caught", "It proves the fish is disease-free"], correct: 0, why: "Ask what the seller means and request details of the fish's actual origin." },
      { q: "A batch contains fish from several sources. What should responsible records do?", a: ["Combine them under one unverified origin", "Keep the sources distinguishable", "Remove the source information"], correct: 1, why: "Separate records preserve traceability for each source." }
    ],
    hard: [
      { q: "A supplier's invoice says 'captive-bred', but the hatchery cannot confirm the batch. What is the most defensible action?", a: ["Treat the claim as verified", "Pause the claim and seek batch-level evidence", "Change the label to wild-caught"], correct: 1, why: "Origin claims should be supported by evidence linked to the actual batch." },
      { q: "Why is chain-of-custody information valuable in ornamental fish trade?", a: ["It links each transfer to the documented source", "It proves every fish has identical genetics", "It replaces health checks"], correct: 0, why: "Chain-of-custody records help maintain traceability through transfers." },
      { q: "Which statement best distinguishes origin from welfare?", a: ["Captive-bred origin guarantees excellent welfare", "Origin describes where/how produced; welfare describes care conditions", "Wild-caught fish never need welfare assessment"], correct: 1, why: "Origin and welfare are related considerations but are not interchangeable." },
      { q: "A fish is bred in captivity but its parent stock was wild-collected. What should sourcing information communicate?", a: ["Only the retail shop name", "The breeding origin and relevant parent-stock context", "That it is automatically impact-free"], correct: 1, why: "Transparent sourcing can include relevant information about broodstock and production." },
      { q: "What is the main weakness of identifying origin by appearance alone?", a: ["Appearance can vary and is not reliable proof of provenance", "All captive-bred fish look identical", "Wild-caught fish have no colour"], correct: 0, why: "Visual traits cannot replace reliable origin documentation." }
    ]
  },
  rescue: {
    easy: [
      { q: "What should you check before adding a new fish to an aquarium?", a: ["Tank compatibility and water conditions", "Only its colour", "Whether it is the smallest fish"], correct: 0, why: "Compatibility and suitable water conditions help protect fish." },
      { q: "What is quarantine used for?", a: ["Observing new fish before introduction", "Making fish change species", "Increasing the number of fish"], correct: 0, why: "Quarantine helps monitor health and reduce disease risk." },
      { q: "What should you do with unwanted aquarium fish?", a: ["Release them into a stream", "Find a responsible rehoming option", "Flush them away"], correct: 1, why: "Never release aquarium animals into natural waterways." },
      { q: "Which is important for fish welfare?", a: ["Clean, suitable water", "Crowded conditions", "No filtration in every tank"], correct: 0, why: "Good water quality is essential for fish health." },
      { q: "If fish are gasping at the surface, what should you do?", a: ["Check water quality and oxygenation promptly", "Add more fish", "Turn off all equipment"], correct: 0, why: "Gasping can signal an urgent water-quality or oxygen problem." }
    ],
    medium: [
      { q: "A new fish shows unusual spots after arrival. What is the safest response?", a: ["Place it straight into the display tank", "Keep it isolated and seek suitable advice", "Share its water with other tanks"], correct: 1, why: "Isolation helps prevent possible disease from spreading." },
      { q: "Why should aquarium water changes be planned rather than random?", a: ["To avoid sudden changes that can stress fish", "To make the water colourful", "To remove the need for testing"], correct: 0, why: "Stable water conditions help reduce stress." },
      { q: "Two fish species have very different water requirements. What should you do?", a: ["Keep them together regardless", "Check compatibility before housing them together", "Choose based only on price"], correct: 1, why: "Fish should only be housed together when their needs are compatible." },
      { q: "A tank filter stops working. What is the priority?", a: ["Restore suitable filtration and monitor water quality", "Feed extra food", "Add untreated water from a river"], correct: 0, why: "Filtration supports water quality; respond promptly and monitor conditions." },
      { q: "Why is overfeeding harmful?", a: ["Uneaten food can degrade water quality", "It guarantees stronger immunity", "It removes waste from the tank"], correct: 0, why: "Excess food can break down and contribute to poor water quality." }
    ],
    hard: [
      { q: "A quarantine tank has limited biological filtration. What should the keeper do?", a: ["Monitor water parameters closely and manage waste", "Assume the water is safe", "Add many fish at once"], correct: 0, why: "Quarantine systems still need careful water-quality management." },
      { q: "After a suspected disease outbreak, why is moving equipment between tanks risky?", a: ["It may transfer pathogens unless properly cleaned", "It changes the fish species", "It improves traceability"], correct: 0, why: "Shared equipment can spread disease between systems." },
      { q: "A fish is repeatedly bullied despite adding hiding places. What is the responsible next step?", a: ["Assess compatibility and separate fish if needed", "Wait until injuries occur", "Reduce water testing"], correct: 0, why: "Persistent aggression may require separation to protect welfare." },
      { q: "Why should treatment decisions consider the species and water parameters?", a: ["Treatments can have different effects and safety limits", "All fish respond identically", "Water parameters do not matter"], correct: 0, why: "Species sensitivity and water conditions affect treatment safety." },
      { q: "A community tank has a sudden ammonia reading. What is the best priority?", a: ["Take prompt corrective action and retest water", "Add more livestock", "Stop filtration"], correct: 0, why: "Ammonia is harmful; respond quickly and verify that levels improve." }
    ]
  },
  master: {
    easy: [
      { q: "Which fish is described as captive-bred?", a: ["One bred and raised under human care", "One caught from a reef", "One found in a river"], correct: 0, why: "Captive-bred fish are produced and raised under human care." },
      { q: "What does a streak count in this game?", a: ["Consecutive correct answers", "The number of fish in a tank", "The room code"], correct: 0, why: "A streak rewards consecutive correct answers." },
      { q: "What is a responsible first step before buying a fish?", a: ["Research its care needs", "Buy the rarest fish", "Choose without checking"], correct: 0, why: "Research helps ensure you can meet the fish's needs." },
      { q: "Which document can help confirm fish origin?", a: ["Supplier records", "A decoration receipt", "A feeding spoon label"], correct: 0, why: "Supplier records can support traceability." },
      { q: "Can captive-bred fish still need careful acclimatisation?", a: ["Yes", "No, never", "Only wild fish need it"], correct: 0, why: "All new fish need appropriate acclimatisation and care." }
    ],
    medium: [
      { q: "Why is a fast answer not always the best decision in fish keeping?", a: ["Care decisions should be based on reliable information", "Speed guarantees accuracy", "Fish welfare is unimportant"], correct: 0, why: "Good decisions require checking the fish's needs and conditions." },
      { q: "Which choice best balances purchase and long-term responsibility?", a: ["Choose a suitable, healthy fish with clear sourcing", "Choose only the cheapest fish", "Buy a fish without a suitable tank"], correct: 0, why: "Responsible ownership considers source, health and long-term care." },
      { q: "What is one limitation of captive breeding as a conservation tool?", a: ["It does not automatically solve every trade or habitat issue", "It always harms wild populations", "It removes the need for welfare standards"], correct: 0, why: "Captive breeding can help, but its benefits depend on responsible practices and context." },
      { q: "Why should a buyer compare care requirements before choosing between species?", a: ["Different species have different needs", "All ornamental fish need identical conditions", "Care depends only on colour"], correct: 0, why: "Species differ in water, diet, behaviour and space requirements." },
      { q: "A seller cannot answer basic care questions. What should a careful buyer do?", a: ["Seek better information before purchasing", "Buy immediately", "Assume all fish are easy to keep"], correct: 0, why: "A buyer should understand the fish's needs before taking responsibility." }
    ],
    hard: [
      { q: "A captive-bred fish is offered from a facility with poor husbandry. Which judgement is strongest?", a: ["Captive-bred status alone does not establish good welfare", "Captive-bred means welfare is guaranteed", "Origin makes health checks unnecessary"], correct: 0, why: "Production method and welfare quality must be assessed separately." },
      { q: "A conservation claim says captive breeding always reduces wild collection. What is the best evaluation?", a: ["Check species, market effects and evidence before accepting the claim", "Accept it without evidence", "Assume it is always false"], correct: 0, why: "Conservation outcomes depend on the species and how the programme operates." },
      { q: "Why might a buyer prefer a supplier with transparent records even if the price is higher?", a: ["Traceability supports informed and responsible purchasing", "Higher price proves perfect welfare", "Records make fish disease-proof"], correct: 0, why: "Transparency helps buyers evaluate sourcing claims; it does not replace welfare checks." },
      { q: "Which approach is most scientifically sound when comparing wild-caught and captive-bred fish?", a: ["Consider evidence on origin, health, welfare and ecological context", "Assume one category is always better", "Judge only by appearance"], correct: 0, why: "A fair comparison considers multiple factors rather than relying on a single label." },
      { q: "A fish has a verified captive-bred origin but arrives in poor condition. What should the buyer conclude?", a: ["The origin claim and current health are separate questions", "Captive-bred fish cannot be unhealthy", "The condition proves it was wild-caught"], correct: 0, why: "Verified origin does not guarantee the health of an individual fish." }
    ]
  },
  lab: {
    easy: [
      { q: "What are broodstock?", a: ["Adult fish selected for breeding", "Fish food pellets", "A type of filter"], correct: 0, why: "Broodstock are fish kept for reproduction." },
      { q: "What is the young stage of a fish called after hatching?", a: ["Larva", "Broodstock", "Filter media"], correct: 0, why: "Many fish pass through a larval stage after hatching." },
      { q: "Why do hatcheries provide suitable hiding or shelter areas when needed?", a: ["To support safety and reduce stress", "To stop all growth", "To change the species"], correct: 0, why: "Suitable environments can support welfare during rearing." },
      { q: "What is an important daily hatchery task?", a: ["Monitoring fish health and water quality", "Ignoring feeding", "Turning off aeration"], correct: 0, why: "Regular monitoring helps detect problems early." },
      { q: "What does selective breeding involve?", a: ["Choosing parents for inherited traits", "Collecting random rocks", "Changing water colour"], correct: 0, why: "Breeders select parent fish for traits that may be inherited." }
    ],
    medium: [
      { q: "Why is record keeping important in a breeding programme?", a: ["It tracks parentage, spawning and outcomes", "It replaces water testing", "It guarantees every offspring is identical"], correct: 0, why: "Records help breeders monitor results and manage lineages." },
      { q: "Why should breeders avoid selecting parents only for appearance?", a: ["Health, diversity and welfare also matter", "Colour is the only inherited trait", "Appearance guarantees disease resistance"], correct: 0, why: "Responsible breeding considers health and genetic diversity as well as appearance." },
      { q: "What is one purpose of separating young fish by size when appropriate?", a: ["To reduce competition and uneven growth risks", "To make all fish the same age", "To eliminate water changes"], correct: 0, why: "Size grading can help manage competition and care." },
      { q: "Why do larval fish often need carefully matched food size?", a: ["Their mouths and feeding abilities are small", "They cannot digest any food", "Food size changes their species"], correct: 0, why: "Appropriately sized food helps young fish feed successfully." },
      { q: "What does maintaining genetic diversity help reduce?", a: ["Risks associated with excessive inbreeding", "The need for clean water", "The need to monitor health"], correct: 0, why: "Genetic diversity can help reduce some risks linked to inbreeding." }
    ],
    hard: [
      { q: "A breeding line shows repeated deformities over generations. What should a responsible breeder review?", a: ["Parent selection, relatedness and husbandry records", "Only the market price", "The colour of the tank"], correct: 0, why: "Breeding history and husbandry should be reviewed to identify possible causes." },
      { q: "Why is a controlled breeding trial more informative than changing many conditions at once?", a: ["It helps identify which factor may affect the outcome", "It guarantees a desired result", "It removes the need for replication"], correct: 0, why: "Changing one factor at a time where practical makes results easier to interpret." },
      { q: "What is a key risk of repeatedly breeding closely related fish?", a: ["Inbreeding can increase expression of harmful inherited traits", "It guarantees stronger offspring", "It prevents all disease"], correct: 0, why: "Close inbreeding can increase the chance of harmful recessive traits." },
      { q: "Why should hatchery survival rates be interpreted with care?", a: ["The starting conditions and measurement methods matter", "A percentage explains every welfare outcome", "Survival rates are never useful"], correct: 0, why: "Rates need context such as life stage, sample size and husbandry conditions." },
      { q: "A hatchery reports rapid growth but no welfare indicators. What information is still needed?", a: ["Health, behaviour, mortality and water-quality information", "Only the fish's selling price", "Only the tank's decoration"], correct: 0, why: "Growth alone does not provide a complete picture of fish welfare." }
    ]
  }
};

const QUESTIONS = Object.fromEntries(
  Object.keys(BASE_QUESTIONS).map(id => [
    id,
    {
      easy: [...BASE_QUESTIONS[id], ...EXTRA_QUESTIONS[id].easy],
      medium: EXTRA_QUESTIONS[id].medium,
      hard: EXTRA_QUESTIONS[id].hard
    }
  ])
);

const DIFFICULTIES = [
  { id: "easy", title: "Easy", count: 10, note: "Build your foundation", color: "green" },
  { id: "medium", title: "Medium", count: 5, note: "Test your understanding", color: "gold" },
  { id: "hard", title: "Hard", count: 5, note: "Take on the expert challenge", color: "violet" }
];

const PLAYER_ROLES = [
  { id: "leader", title: "Team Leader", detail: "Coordinates the team and starts the mission." },
  { id: "detective", title: "Fish Detective", detail: "Looks for clues about fish origin and identity." },
  { id: "guardian", title: "Aquarium Guardian", detail: "Focuses on fish health, welfare and safe choices." },
  { id: "researcher", title: "Researcher", detail: "Checks evidence about breeding and conservation." }
];



const TEAM_SCENES = [
  {
    title: "The Fish Market",
    setting: "A busy ornamental fish market",
    art: "🏪🐠🫧",
    intro: "A new shipment has arrived. Your team must work out what is known — and what still needs checking — before any fish are purchased.",
    tasks: {
      leader: { q: "Your team has mixed evidence. What should happen before a decision is made?", a: ["Buy the fish immediately", "Ask each specialist to report their evidence, then decide", "Ignore the missing information"], correct: 1, why: "A good leader gathers evidence from every role before the team decides." },
      detective: { q: "The seller says a fish is captive-bred but has no batch record. What is your finding?", a: ["Origin is verified", "More traceability evidence is needed", "It must be wild-caught"], correct: 1, why: "A claim needs evidence linked to the actual fish or shipment." },
      guardian: { q: "A fish is breathing rapidly in a crowded holding tank. What is your priority?", a: ["Check water quality and reduce stress", "Add more fish", "Move it straight into a display tank"], correct: 0, why: "Fish welfare and immediate condition should be checked first." },
      researcher: { q: "Which information best supports a reliable comparison of fish sources?", a: ["Species name only", "Documented source and production method", "Shop decoration"], correct: 1, why: "Source and production records help distinguish origin claims." }
    }
  },
  {
    title: "The Coral Reef",
    setting: "A natural reef ecosystem",
    art: "🪸🌊🐟",
    intro: "Your team explores a reef and considers how ornamental fish collection can affect wild habitats.",
    tasks: {
      leader: { q: "The team finds that collection pressure may affect a local population. What should you do?", a: ["Discuss lower-impact alternatives using the team's findings", "Ignore the habitat", "Recommend collecting more"], correct: 0, why: "A team decision should consider evidence and ecosystem impacts." },
      detective: { q: "What evidence would help confirm a fish was collected from this reef?", a: ["A traceable collection and supplier record", "Its bright colour", "A guess based on its size"], correct: 0, why: "Appearance cannot prove origin; traceable records are more useful." },
      guardian: { q: "Which action best protects the reef during fish collection?", a: ["Avoid damaging coral and follow responsible collection practices", "Break coral to catch fish faster", "Take every fish found"], correct: 0, why: "Habitat damage and excessive collection can harm reef ecosystems." },
      researcher: { q: "Why should wild population data be monitored?", a: ["To understand population trends and possible collection impacts", "To choose tank decorations", "To prove every fish is captive-bred"], correct: 0, why: "Monitoring helps assess conservation status and management needs." }
    }
  },
  {
    title: "The Aquarium Rescue Station",
    setting: "A fish-care and quarantine facility",
    art: "🛟🐢💧",
    intro: "Several fish need attention. Your team must choose actions that protect animal welfare and prevent disease spread.",
    tasks: {
      leader: { q: "Two specialists recommend different actions for a sick new arrival. What is the best next step?", a: ["Review the health evidence and agree on a safe plan", "Choose randomly", "Release the fish outdoors"], correct: 0, why: "Good coordination uses evidence and prioritises fish welfare." },
      detective: { q: "A fish arrived with no source paperwork. What should be recorded?", a: ["The missing origin information and supplier details", "A made-up origin", "Nothing"], correct: 0, why: "Accurate records preserve transparency and help trace problems." },
      guardian: { q: "What is the safest routine for a newly arrived fish?", a: ["Quarantine and observe it", "Immediately mix it with all other fish", "Skip health checks"], correct: 0, why: "Quarantine and observation can reduce disease risks." },
      researcher: { q: "Which set of observations helps assess fish welfare?", a: ["Behaviour, appetite, health and water quality", "Only sale price", "Only body colour"], correct: 0, why: "Welfare assessment uses several indicators, not a single feature." }
    }
  },
  {
    title: "The Hatchery Laboratory",
    setting: "A responsible fish-breeding hatchery",
    art: "🧪🫧🐣",
    intro: "Your team visits a hatchery to investigate how captive-bred ornamental fish are produced and cared for.",
    tasks: {
      leader: { q: "The hatchery shares breeding and care records. How should the team use them?", a: ["Check the records together before making a claim", "Assume every claim is true without review", "Ignore the records"], correct: 0, why: "A leader helps the team evaluate evidence rather than assume." },
      detective: { q: "Which record helps connect young fish to their hatchery batch?", a: ["Batch and production records", "Tank colour chart", "Shop music schedule"], correct: 0, why: "Batch records help link fish to a documented production source." },
      guardian: { q: "What should hatchery staff monitor every day?", a: ["Water quality, feeding and fish health", "Only the market price", "Only room decorations"], correct: 0, why: "Daily monitoring supports fish health and welfare." },
      researcher: { q: "What does selective breeding involve?", a: ["Choosing parent fish for inherited traits", "Collecting fish from a reef", "Changing water colour"], correct: 0, why: "Selective breeding chooses broodstock for traits across generations." }
    }
  },
  {
    title: "The Conservation Decision Centre",
    setting: "A team conservation planning room",
    art: "🌏🌿🐠",
    intro: "Your team combines all its findings and chooses a responsible path for ornamental fish keeping.",
    tasks: {
      leader: { q: "Which final recommendation best balances sourcing, welfare and conservation?", a: ["Choose traceable fish and check their care needs", "Choose only the rarest fish", "Buy without asking about origin"], correct: 0, why: "Responsible decisions consider verified origin, health, welfare and suitability." },
      detective: { q: "What is the strongest conclusion when source documents are complete and consistent?", a: ["The origin claim is better supported", "The fish needs no care", "The species cannot be wild-caught"], correct: 0, why: "Consistent documentation supports traceability, but does not replace welfare checks." },
      guardian: { q: "What must a keeper prepare before bringing a fish home?", a: ["A suitable, cycled aquarium and care plan", "An unprepared empty bowl", "A plan to release it later"], correct: 0, why: "Preparation helps provide stable conditions and long-term care." },
      researcher: { q: "What is a balanced statement about captive-bred fish?", a: ["They may reduce pressure on wild populations, but still need good care", "They have no environmental footprint", "They never need health checks"], correct: 0, why: "Captive breeding can help conservation, but responsible husbandry remains essential." }
    }
  }
];

const ROLE_EMOJI = { leader: "🧭", detective: "🔎", guardian: "🛟", researcher: "🔬" };

function makeCode() { return Math.random().toString(36).slice(2, 8).toUpperCase(); }

function shuffleQuestionAnswers(sourceQuestions) {
  return sourceQuestions.map(question => {
    const answers = question.a.map((text, originalIndex) => ({ text, originalIndex }));
    for (let i = answers.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [answers[i], answers[j]] = [answers[j], answers[i]];
    }
    return { ...question, a: answers.map(item => item.text), correct: answers.findIndex(item => item.originalIndex === question.correct) };
  });
}

export default function App() {
  const [page, setPage] = useState("home");
  const [nickname, setNickname] = useState("");
  const [mode, setMode] = useState("detective");
  const [difficulty, setDifficulty] = useState("easy");
  const [selectedRole, setSelectedRole] = useState("leader");
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [chosen, setChosen] = useState(null);
  const [finished, setFinished] = useState(false);
  const [roomCode, setRoomCode] = useState("");
  const [room, setRoom] = useState(null);
  const [playerId, setPlayerId] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [teamChoice, setTeamChoice] = useState(null);
  const [teamFeedback, setTeamFeedback] = useState(false);
  const [storyOutcome, setStoryOutcome] = useState(null);
  const [playQuestions, setPlayQuestions] = useState([]);
  const [soloMissionId, setSoloMissionId] = useState("");
  const [leaderboardType, setLeaderboardType] = useState("solo");
  const [soloLeaderboard, setSoloLeaderboard] = useState([]);
  const [multiLeaderboard, setMultiLeaderboard] = useState([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);

  const questions = playQuestions.length ? playQuestions : (QUESTIONS[mode]?.[difficulty] || QUESTIONS.detective.easy);
  const question = questions[index];
  const playerName = nickname.trim() || "Aqua Explorer";

  useEffect(() => {
    if (page !== "leaderboard" || !db) return;
    setLeaderboardLoading(true);
    const soloUnsub = onValue(ref(db, "aquaQuestNew/leaderboards/solo"), snap => {
      const rows = Object.entries(snap.val() || {}).map(([id, value]) => ({ id, ...value }));
      rows.sort((a, b) => (b.totalPoints || 0) - (a.totalPoints || 0));
      setSoloLeaderboard(rows);
      setLeaderboardLoading(false);
    }, () => setLeaderboardLoading(false));
    const multiUnsub = onValue(ref(db, "aquaQuestNew/leaderboards/multiplayer"), snap => {
      const rows = Object.entries(snap.val() || {}).map(([id, value]) => ({ id, ...value }));
      rows.sort((a, b) => (b.totalPoints || 0) - (a.totalPoints || 0));
      setMultiLeaderboard(rows);
      setLeaderboardLoading(false);
    }, () => setLeaderboardLoading(false));
    return () => { soloUnsub(); multiUnsub(); };
  }, [page]);

  useEffect(() => {
    if (!roomCode || !db) return;
    const unsub = onValue(ref(db, `aquaQuestNew/rooms/${roomCode}`), snap => setRoom(snap.val()));
    return () => unsub();
  }, [roomCode]);

  async function createRoom() {
    if (!nickname.trim()) { setNotice("Please enter your nickname first."); return; }
    if (!firebaseReady) { setNotice("To enable online rooms, copy your existing .env file into this new project folder."); return; }
    setBusy(true);
    try {
      const uid = await getPlayerId();
      const code = makeCode();
      setRoom(null);
      setSelectedRole("leader");
      setTeamChoice(null);
      setTeamFeedback(false);
      setStoryOutcome(null);
      setIndex(0); setScore(0); setStreak(0); setChosen(null); setFinished(false);
      await set(ref(db, `aquaQuestNew/rooms/${code}`), {
        code, status: "lobby", hostId: uid, sceneIndex: 0, createdAt: Date.now(),
        players: { [uid]: { name: playerName, role: "leader", score: 0, joinedAt: Date.now() } },
        difficulty: "easy"
      });
      setPlayerId(uid); setRoomCode(code); setNotice(""); setPage("lobby");
    } catch (e) { setNotice(e.message); }
    setBusy(false);
  }

  async function joinRoom() {
    if (!nickname.trim()) { setNotice("Please enter your nickname first."); return; }
    const code = roomCode.trim().toUpperCase();
    if (!code) { setNotice("Enter the room code."); return; }
    if (!firebaseReady) { setNotice("Online rooms need your Firebase settings copied into this project."); return; }
    setBusy(true);
    try {
      const uid = await getPlayerId();
      const roomRef = ref(db, `aquaQuestNew/rooms/${code}`);
      const snap = await get(roomRef);
      if (!snap.exists()) throw new Error("Room not found. Check the code.");
      const data = snap.val();
      if (data.status !== "lobby") throw new Error("This room has already started.");
      if (Object.keys(data.players || {}).length >= 4 && !data.players?.[uid]) throw new Error("This room is full (4 players maximum).");
      const usedRoles = Object.values(data.players || {}).map(player => player.role);
      const availableRole = PLAYER_ROLES.find(role => !usedRoles.includes(role.id));
      if (!availableRole) throw new Error("All four team roles are already taken.");
      await set(ref(db, `aquaQuestNew/rooms/${code}/players/${uid}`), { name: playerName, role: availableRole.id, score: 0, joinedAt: Date.now() });
      setSelectedRole(availableRole.id);
      setPlayerId(uid); setRoomCode(code); setNotice(""); setPage("lobby");
    } catch (e) { setNotice(e.message); }
    setBusy(false);
  }

  async function startGame() {
    if (!room || room.hostId !== playerId) { setNotice("Only the Team Leader who created this room can start the mission."); return; }
    const players = Object.values(room.players || {});
    if (players.length < 2) { setNotice("Invite at least one teammate before starting."); return; }
    if (players.length !== 4 || PLAYER_ROLES.some(role => !players.some(player => player.role === role.id))) {
      setNotice("Your team needs four players, each with a different role, before starting.");
      return;
    }
    setNotice("");
    await update(ref(db, `aquaQuestNew/rooms/${roomCode}`), { status: "playing", mode, difficulty, sceneIndex: 0, teamProgress: {} });
  }

  async function startMode(id, level = difficulty) {
    setMode(id); setDifficulty(level); setIndex(0); setScore(0); setStreak(0); setChosen(null); setFinished(false);
    const source = QUESTIONS[id]?.[level] || QUESTIONS.detective.easy;
    setPlayQuestions(shuffleQuestionAnswers(source));
    setSoloMissionId(`${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
    try {
      if (firebaseReady) setPlayerId(await getPlayerId());
    } catch (e) { setNotice(`Could not connect your player account: ${e.message}`); }
    setPage("game");
  }

  async function saveSoloMission(finalScore) {
    if (!firebaseReady || !db || !soloMissionId) return;
    try {
      const uid = playerId || await getPlayerId();
      setPlayerId(uid);
      const playerRef = ref(db, `aquaQuestNew/leaderboards/solo/${uid}`);
      await runTransaction(playerRef, current => {
        const data = current || { name: playerName, totalPoints: 0, missions: {} };
        data.missions = data.missions || {};
        if (data.missions[soloMissionId]) return data;
        data.name = playerName;
        data.totalPoints = (data.totalPoints || 0) + finalScore;
        data.missions[soloMissionId] = { points: finalScore, mode, difficulty, completedAt: Date.now() };
        return data;
      });
    } catch (e) {
      setNotice(`Your mission finished, but its solo score could not be saved: ${e.message}`);
    }
  }

  async function chooseRole(roleId) {
    const taken = Object.entries(room?.players || {}).some(([id, player]) => id !== playerId && player.role === roleId);
    if (taken) { setNotice("That role is already taken. Please choose another role."); return; }
    setSelectedRole(roleId);
    setNotice("");
    if (db && roomCode && playerId) {
      await update(ref(db, `aquaQuestNew/rooms/${roomCode}/players/${playerId}`), { role: roleId });
    }
  }

  useEffect(() => {
    if (!roomCode || !room) return;
    if (room.status === "closed") {
      setRoomCode("");
      setRoom(null);
      setSelectedRole("leader");
      setTeamChoice(null);
      setTeamFeedback(false);
      setStoryOutcome(null);
      setNotice("The Team Leader has closed this room. Everyone has been returned to the home screen.");
      setPage("home");
    } else if (room.status === "story") {
      setStoryOutcome(room.sceneStory || null);
      setPage("teamStory");
    } else if (room.status === "playing") {
      setTeamChoice(null);
      setTeamFeedback(false);
      setStoryOutcome(null);
      setPage("teamMission");
    } else if (room.status === "complete") {
      setPage("teamComplete");
    }
  }, [room?.status, room?.sceneIndex, roomCode]);


  const myRole = room?.players?.[playerId]?.role || selectedRole;
  const currentSceneIndex = Math.min(room?.sceneIndex || 0, TEAM_SCENES.length - 1);
  const currentScene = TEAM_SCENES[currentSceneIndex];
  const roleTask = currentScene?.tasks?.[myRole];
  const currentTeamProgress = room?.teamProgress?.[currentSceneIndex] || {};
  const myTeamProgress = currentTeamProgress?.[playerId];

  function playAnswerSound(isCorrect) {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      const audio = new AudioContextClass();
      const now = audio.currentTime;
      const notes = isCorrect ? [660, 880] : [220];
      notes.forEach((frequency, index) => {
        const oscillator = audio.createOscillator();
        const gain = audio.createGain();
        const start = now + index * (isCorrect ? 0.12 : 0);
        oscillator.type = isCorrect ? "sine" : "triangle";
        oscillator.frequency.setValueAtTime(frequency, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.16, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + (isCorrect ? 0.16 : 0.22));
        oscillator.connect(gain);
        gain.connect(audio.destination);
        oscillator.start(start);
        oscillator.stop(start + (isCorrect ? 0.18 : 0.24));
      });
      window.setTimeout(() => audio.close().catch(() => {}), 700);
    } catch (error) {
      // Audio is optional; answering should still work if sound is unavailable.
    }
  }

  async function submitTeamAnswer(choiceIndex) {
    if (myTeamProgress || teamChoice !== null || !roleTask) return;
    setTeamChoice(choiceIndex);
    setTeamFeedback(true);
    const correct = choiceIndex === roleTask.correct;
    playAnswerSound(correct);
    const oldScore = room?.players?.[playerId]?.score || 0;
    await update(ref(db, `aquaQuestNew/rooms/${roomCode}/players/${playerId}`), {
      score: oldScore + (correct ? 100 : 0)
    });
    await set(ref(db, `aquaQuestNew/rooms/${roomCode}/teamProgress/${currentSceneIndex}/${playerId}`), {
      role: myRole, choice: choiceIndex, correct, completedAt: Date.now()
    });
  }

  async function advanceTeamScene() {
    if (!room || room.hostId !== playerId) return;
    const players = Object.entries(room.players || {});
    const progress = room.teamProgress?.[currentSceneIndex] || {};
    const completedCount = Object.keys(progress).length;
    if (completedCount < players.length) {
      setNotice("Wait until every teammate has completed their role mission.");
      return;
    }

    const correctCount = Object.values(progress).filter(item => item.correct).length;
    const outcome = correctCount === players.length ? "success" : "setback";
    const sceneStory = {
      sceneIndex: currentSceneIndex,
      sceneTitle: currentScene.title,
      outcome,
      correctCount,
      playerCount: players.length,
      story: outcome === "success"
        ? `Excellent teamwork! Your specialists combined their evidence in ${currentScene.title.toLowerCase()}. The team made careful choices, protected fish welfare, and moved the mission forward.`
        : `The team faced a setback in ${currentScene.title.toLowerCase()}. Some clues were missed, so the plan did not go perfectly. The team has reviewed the evidence and learned what to improve before the next scene.`
    };

    setNotice("");
    await update(ref(db, `aquaQuestNew/rooms/${roomCode}`), {
      status: "story",
      sceneStory
    });
  }

  async function continueAfterStory() {
    if (!room || room.hostId !== playerId) return;
    if (currentSceneIndex + 1 >= TEAM_SCENES.length) {
      const entries = Object.entries(room.players || {});
      await Promise.all(entries.map(async ([uid, player]) => {
        const playerRef = ref(db, `aquaQuestNew/leaderboards/multiplayer/${uid}`);
        await runTransaction(playerRef, current => {
          const data = current || { name: player.name || "Aqua Explorer", totalPoints: 0, rooms: {} };
          data.rooms = data.rooms || {};
          if (data.rooms[roomCode] !== undefined) return data;
          data.name = player.name || data.name || "Aqua Explorer";
          data.totalPoints = (data.totalPoints || 0) + (player.score || 0);
          data.rooms[roomCode] = { points: player.score || 0, completedAt: Date.now() };
          return data;
        });
      }));
      await update(ref(db, `aquaQuestNew/rooms/${roomCode}`), { status: "complete" });
    } else {
      await update(ref(db, `aquaQuestNew/rooms/${roomCode}`), {
        status: "playing",
        sceneIndex: currentSceneIndex + 1,
        sceneStory: null
      });
    }
  }

  async function leaveMultiplayer() {
    if (roomCode && db && room?.hostId === playerId) {
      try {
        await update(ref(db, `aquaQuestNew/rooms/${roomCode}`), {
          status: "closed",
          closedAt: Date.now(),
          closedBy: playerId
        });
      } catch (e) {
        setNotice(`Could not close the room: ${e.message}`);
        return;
      }
    }
    resetHome();
    setSelectedRole("leader");
    setTeamChoice(null);
    setTeamFeedback(false);
    setStoryOutcome(null);
    setIndex(0); setScore(0); setStreak(0); setChosen(null); setFinished(false);
  }

  async function answer(i) {
    if (chosen !== null) return;
    setChosen(i);
    const correct = i === question.correct;
    playAnswerSound(correct);
    const newScore = score + (correct ? 100 + streak * 20 : 0);
    const newStreak = correct ? streak + 1 : 0;
    setScore(newScore); setStreak(newStreak);
    if (db && roomCode && playerId) {
      update(ref(db, `aquaQuestNew/rooms/${roomCode}/players/${playerId}`), { score: newScore, name: playerName }).catch(() => {});
    }
  }

  function nextQuestion() {
    if (index + 1 >= questions.length) { setFinished(true); setPage("result"); saveSoloMission(score); }
    else { setIndex(index + 1); setChosen(null); }
  }

  function resetHome() {
    setPage("home"); setRoomCode(""); setRoom(null); setNotice(""); setChosen(null);
    setTeamChoice(null); setTeamFeedback(false); setStoryOutcome(null);
    setSelectedRole("leader"); setIndex(0); setScore(0); setStreak(0); setFinished(false);
  }

  const sortedPlayers = useMemo(() => Object.values(room?.players || {}).sort((a,b) => (b.score || 0) - (a.score || 0)), [room]);

  return <div className="app-shell">
    <header className="topbar">
      <button className="brand" onClick={roomCode ? leaveMultiplayer : resetHome}><span className="brand-mark"><Fish size={25}/></span><span>AQUA <b>QUEST</b><small>ORNAMENTAL FISH ADVENTURE</small></span></button>
      <div className="top-actions"><span className="theme-pill"><Waves size={15}/> WILD-CAUGHT vs CAPTIVE-BRED</span><button className="icon-button" title="Leaderboard" onClick={() => setPage("leaderboard")}><Trophy/></button></div>
    </header>

    {page === "home" && <main className="home-layout">
      <section className="hero">
        <div className="eyebrow"><Sparkles size={15}/> THE ORNAMENTAL FISH ADVENTURE</div>
        <h1>Discover the fish.<br/><em>Protect their future.</em></h1>
        <p>Explore the differences between wild-caught and captive-bred ornamental fish through interactive missions and friendly challenges.</p>
        <div className="stats"><span><Search/> 4 game modes</span><span><Clock3/> 20 questions per mode</span><span><Users/> 4-player team rooms</span></div>
      </section>

      <section className="player-entry-strip">
        <div><div className="card-kicker">01 / PLAYER ENTRY</div><h2>Welcome to Aqua Quest</h2><p>Enter your nickname once, then choose how you want to play.</p></div>
        <input value={nickname} onChange={e => setNickname(e.target.value)} placeholder="Your nickname..." maxLength={18}/>
      </section>

      <div className="home-choice-grid">
        <section className="home-choice-card explore-choice">
          <div className="choice-icon"><Search size={28}/></div>
          <div className="card-kicker">02 / SOLO ADVENTURE</div>
          <h2>Explore Game Modes</h2>
          <p>Play at your own pace. Choose from four fish-learning adventures, each with Easy, Medium and Hard levels.</p>
          <ul><li>Fish Detective</li><li>Aquarium Rescue</li><li>Fish Master Challenge</li><li>Breeding Lab</li></ul>
          <button className="primary-button" onClick={() => nickname.trim() ? setPage("modes") : setNotice("Please enter your nickname first.")}>Explore game modes <span>→</span></button>
        </section>

        <section className="home-choice-card multiplayer-choice">
          <div className="choice-icon"><Users size={28}/></div>
          <div className="card-kicker">03 / PLAY WITH FRIENDS</div>
          <h2>Multiplayer</h2>
          <p>Create a team room or join a friend's room with a 6-character room code. Work together on a shared fish mission.</p>
          <button className="secondary-button" disabled={busy} onClick={createRoom}><Plus size={18}/> Create online room</button>
          <div className="join-row"><input value={roomCode} onChange={e => setRoomCode(e.target.value)} placeholder="Enter room code" maxLength={6}/><button onClick={joinRoom} disabled={busy}><LogIn size={17}/> Join</button></div>
          <small className="muted">{firebaseReady ? "Online multiplayer is ready." : "Online multiplayer requires Firebase configuration."}</small>
        </section>
      </div>

      <section className="group-card home-group-card">
        <div className="card-kicker">OUR TEAM / GROUP 1</div>
        <h2>SQ33303 Ornamental Culture</h2>
        <p className="group-intro">Wild-Caught vs Captive-Bred Ornamental Fish</p>
        <div className="group-member"><span>01</span><b>Mohd Aqiel Asyhraf</b><small>YS23210005</small></div>
        <div className="group-member"><span>02</span><b>Liyana Farina Mohammed</b><small>YS23210008</small></div>
        <div className="group-member"><span>03</span><b>Jeremy Smith Yunsai</b><small>YS23210015</small></div>
        <div className="group-member"><span>04</span><b>Mohammad Fazree Roslee</b><small>YS23210018</small></div>
        <div className="group-foot">LEARN · EXPLORE · PROTECT AQUATIC LIFE</div>
      </section>

      <section className="feature-card">
        <div className="fish-illustration"><div className="bubble b1"/><div className="bubble b2"/><div className="big-fish">🐠</div><div className="small-fish">🐟</div></div>
        <div className="feature-caption">EXPLORE · LEARN · COMPETE</div>
        <div className="compare"><div><span>🌊</span><b>WILD-CAUGHT</b><small>Collected from natural habitats</small></div><div className="vs">VS</div><div><span>🫧</span><b>CAPTIVE-BRED</b><small>Born and raised under human care</small></div></div>
      </section>
    </main>}
    {page === "modes" && <main className="content-page">
      <button className="back-button" onClick={() => setPage("home")}><ArrowLeft size={17}/> Back home</button>
      <div className="section-heading"><div className="eyebrow">02 / CHOOSE YOUR MISSION</div><h1>Ready, {playerName}?</h1><p>Choose a game mode and collect knowledge points.</p></div>
      <div className="mode-grid">{MODES.map(m => { const Icon = m.icon; return <button className={`mode-card ${m.color}`} key={m.id} onClick={() => { setMode(m.id); setPage("difficulty"); }}><div className="mode-icon"><Icon size={30}/></div><span className="mode-tag">{m.tag}</span><h3>{m.title}</h3><p>{m.subtitle}</p><span className="play-link">Play mission <b>→</b></span></button>; })}</div>
    </main>}

    {page === "difficulty" && <main className="content-page">
      <button className="back-button" onClick={() => setPage("modes")}><ArrowLeft size={17}/> Back to game modes</button>
      <div className="section-heading"><div className="eyebrow">03 / CHOOSE DIFFICULTY</div><h1>{MODES.find(m=>m.id===mode)?.title}</h1><p>Choose your level. Each level has its own set of questions.</p></div>
      <div className="mode-grid difficulty-grid">{DIFFICULTIES.map(level => <button className={`mode-card ${level.color}`} key={level.id} onClick={() => startMode(mode, level.id)}><span className="mode-tag">{level.count} QUESTIONS</span><h3>{level.title}</h3><p>{level.note}</p><span className="play-link">Start level <b>→</b></span></button>)}</div>
    </main>}

    {page === "lobby" && <main className="content-page narrow">
      <div className="eyebrow">ONLINE MULTIPLAYER ROOM</div><h1>Waiting for explorers</h1><p>Share this code with your friends. Choose a unique role, then the host can start a team mission. Up to 4 players can join.</p>
      <div className="code-panel"><small>YOUR ROOM CODE</small><strong>{roomCode}</strong><button onClick={() => navigator.clipboard?.writeText(roomCode)}><Copy size={16}/> Copy code</button></div>
      <section className="room-role-panel">
        <div className="card-kicker">YOUR MISSION ROLE</div>
        <p>Choose a role for your team. Each player should take a different role.</p>
        <div className="role-grid">{PLAYER_ROLES.map(role => <button key={role.id} className={`role-option ${selectedRole===role.id ? "selected" : ""}`} onClick={() => chooseRole(role.id)} disabled={room?.hostId === playerId || Object.entries(room?.players || {}).some(([id, player]) => id !== playerId && player.role === role.id)}><b>{role.title}</b><small>{role.detail}</small></button>)}</div>
      </section>
      <div className="player-list">{sortedPlayers.map((p,i) => <div className="player-row" key={i}><span className="avatar">{p.name?.slice(0,1)?.toUpperCase()}</span><b>{p.name}</b><span>{PLAYER_ROLES.find(r=>r.id===p.role)?.title || (i===0 ? "Room host" : "Choosing role")}</span></div>)}</div>
      <label className="room-difficulty-label">Team mission
        <select value={room?.mode || mode} onChange={e => { setMode(e.target.value); if (db && roomCode) update(ref(db, `aquaQuestNew/rooms/${roomCode}`), { mode: e.target.value }); }}>
          {MODES.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
        </select>
      </label>
      <label className="room-difficulty-label">Mission difficulty
        <select value={difficulty} onChange={e => { setDifficulty(e.target.value); if (db && roomCode) update(ref(db, `aquaQuestNew/rooms/${roomCode}`), { difficulty: e.target.value }); }}>
          {DIFFICULTIES.map(level => <option key={level.id} value={level.id}>{level.title} · {level.count} questions</option>)}
        </select>
      </label>
      {room?.hostId === playerId ? <button className="primary-button" onClick={() => startGame()}><Fish size={18}/> Start team mission</button> : <p className="muted">Waiting for the Team Leader to start the mission…</p>}
      <button className="back-button centered" onClick={leaveMultiplayer}>Leave room</button>
    </main>}


    {page === "teamMission" && currentScene && roleTask && <main className="content-page team-mission-page">
      <div className="game-top">
        <div className="progress-label">TEAM ADVENTURE · SCENE {currentSceneIndex + 1} / {TEAM_SCENES.length}</div>
        <div className="score-chip"><Trophy size={16}/> {room?.players?.[playerId]?.score || 0} PTS</div>
      </div>
      <div className="team-scene-hero">
        <div className="team-scene-art" aria-label={currentScene.setting}>{currentScene.art}</div>
        <div className="eyebrow">SCENE {currentSceneIndex + 1} · {currentScene.setting}</div>
        <h1>{currentScene.title}</h1>
        <p>{currentScene.intro}</p>
      </div>
      <section className="team-role-task">
        <div className="team-role-heading"><span>{ROLE_EMOJI[myRole]}</span><div><small>YOUR PERSONAL MISSION</small><h2>{PLAYER_ROLES.find(role => role.id === myRole)?.title}</h2></div></div>
        <h3>{roleTask.q}</h3>
        <div className="answer-list">
          {roleTask.a.map((answerText, i) => <button key={i} disabled={!!myTeamProgress || teamChoice !== null} className={`answer-option ${teamChoice === i ? (i === roleTask.correct ? "correct" : "wrong") : teamChoice !== null && i === roleTask.correct ? "reveal" : ""}`} onClick={() => submitTeamAnswer(i)}>
            <span className="answer-letter">{String.fromCharCode(65 + i)}</span>{answerText}
          </button>)}
        </div>
        {(myTeamProgress || teamFeedback) && <div className={`explanation ${(myTeamProgress?.correct ?? teamChoice === roleTask.correct) ? "good" : "try-again"}`}>
          <b>{(myTeamProgress?.correct ?? teamChoice === roleTask.correct) ? "Mission complete! +100 points" : "Mission complete — review the clue"}</b>
          <p>{roleTask.why}</p>
        </div>}
      </section>
      <section className="team-progress-panel">
        <div className="card-kicker">TEAM PROGRESS · {Object.keys(currentTeamProgress).length} / {Object.keys(room?.players || {}).length} COMPLETE</div>
        <div className="team-progress-list">{Object.entries(room?.players || {}).map(([id, player]) => <div className="team-progress-person" key={id}><span>{ROLE_EMOJI[player.role] || "🐟"}</span><b>{player.name}</b><small>{currentTeamProgress[id] ? "Mission complete" : "Investigating…"}</small></div>)}</div>
      </section>
      {room?.hostId === playerId && <button className="primary-button" onClick={advanceTeamScene} disabled={Object.keys(currentTeamProgress).length < Object.keys(room?.players || {}).length}>
        {currentSceneIndex === TEAM_SCENES.length - 1 ? "Complete team adventure" : "Continue to next scene"} →
      </button>}
      <button className="back-button centered" onClick={leaveMultiplayer}>Leave mission</button>
    </main>}


    {page === "teamStory" && room?.sceneStory && <main className="content-page narrow team-story-page">
      <div className="result-medal">{room.sceneStory.outcome === "success" ? "🌟" : "🌊"}</div>
      <div className="eyebrow">TEAM STORY · SCENE {room.sceneStory.sceneIndex + 1} / {TEAM_SCENES.length}</div>
      <h1>{room.sceneStory.outcome === "success" ? "A successful chapter!" : "A setback — and a lesson learned"}</h1>
      <h2>{room.sceneStory.sceneTitle}</h2>
      <div className={`team-story-outcome ${room.sceneStory.outcome}`}>
        <b>{room.sceneStory.outcome === "success" ? "MISSION SUCCESS" : "MISSION NEEDS IMPROVEMENT"}</b>
        <p>{room.sceneStory.story}</p>
        <small>{room.sceneStory.correctCount} of {room.sceneStory.playerCount} teammates answered correctly.</small>
      </div>
      <section className="team-progress-panel">
        <div className="card-kicker">WHAT HAPPENS NEXT?</div>
        <p>{room.sceneStory.outcome === "success"
          ? "Your team's careful investigation has opened the way to the next part of the adventure."
          : "The team has learned from this outcome. Carry that knowledge into the next challenge."}</p>
      </section>
      {room.hostId === playerId
        ? <button className="primary-button" onClick={continueAfterStory}>{currentSceneIndex === TEAM_SCENES.length - 1 ? "Finish team adventure" : "Continue the story"} →</button>
        : <p className="muted">Waiting for the Team Leader to continue the story…</p>}
      <button className="back-button centered" onClick={leaveMultiplayer}>Leave room</button>
    </main>}

    {page === "teamComplete" && <main className="content-page narrow result-page">
      <div className="result-medal">🏆</div><div className="eyebrow">TEAM ADVENTURE COMPLETE</div>
      <h1>You protected the future together!</h1>
      <p>Your team completed all five scenes and combined its specialist knowledge.</p>
      <div className="team-progress-panel"><div className="card-kicker">FINAL TEAM SCORES</div>
        {sortedPlayers.map(player => <div className="team-progress-person" key={player.name}><span>{ROLE_EMOJI[player.role] || "🐟"}</span><b>{player.name}</b><small>{player.score || 0} points</small></div>)}
      </div>
      <button className="primary-button" onClick={leaveMultiplayer}>Back to home</button>
    </main>}

    {page === "game" && question && <main className="game-page">
      <div className="game-top"><button className="back-button" onClick={() => setPage("modes")}><ArrowLeft size={17}/> Exit mission</button><div className="progress-label">{difficulty.toUpperCase()} · QUESTION {index+1} / {questions.length}</div><div className="score-chip"><Trophy size={16}/> {score} PTS</div></div>
      <div className="progress-track"><div style={{width: `${((index+1)/questions.length)*100}%`}}/></div>
      <div className="question-card"><div className="question-icon">{mode === "rescue" ? "🌿" : mode === "lab" ? "🧬" : mode === "master" ? "🏆" : "🔎"}</div><div className="eyebrow">{MODES.find(m=>m.id===mode)?.title}</div><h2>{question.q}</h2>
        <div className="answer-list">{question.a.map((a,i) => <button key={i} disabled={chosen!==null} className={`answer-option ${chosen===i ? (i===question.correct ? "correct" : "wrong") : chosen!==null && i===question.correct ? "reveal" : ""}`} onClick={() => answer(i)}><span className="answer-letter">{String.fromCharCode(65+i)}</span>{a}{chosen===i && (i===question.correct ? <CheckCircle2/> : "✕")}</button>)}</div>
        {chosen!==null && <div className={`explanation ${chosen===question.correct ? "good" : "try-again"}`}><b>{chosen===question.correct ? "Correct! + points" : "Good try — learn this clue"}</b><p>{question.why}</p><button onClick={nextQuestion}>{index+1===questions.length ? "See results" : "Next question"} →</button></div>}
      </div>
    </main>}

    {page === "result" && <main className="content-page narrow result-page"><div className="result-medal">🏆</div><div className="eyebrow">MISSION COMPLETE</div><h1>Great exploring, {playerName}!</h1><div className="result-score">{score}<small>POINTS</small></div><p>You completed the {difficulty} {MODES.find(m=>m.id===mode)?.title} mission.</p><div className="result-stats"><div><b>{questions.length}</b><small>Questions</small></div><div><b>{score/100}</b><small>Correct answers (score units)</small></div><div><b>{streak}</b><small>Final streak</small></div></div><button className="primary-button" onClick={() => startMode(mode)}><RotateCcw size={17}/> Play again</button><button className="secondary-button" onClick={() => setPage("modes")}>Choose another mode</button><button className="back-button centered" onClick={resetHome}>Back to home</button></main>}

    {page === "leaderboard" && <main className="content-page narrow">
      <button className="back-button" onClick={resetHome}><ArrowLeft size={17}/> Back home</button>
      <div className="eyebrow">AQUA QUEST RANKINGS</div><h1><Crown size={30}/> Leaderboard</h1>
      <p>Solo and multiplayer scores are ranked separately.</p>
      <div className="leaderboard-tabs" style={{ display: "flex", gap: 10, margin: "22px 0" }}>
        <button className={leaderboardType === "solo" ? "primary-button" : "secondary-button"} onClick={() => setLeaderboardType("solo")}>Solo leaderboard</button>
        <button className={leaderboardType === "multiplayer" ? "primary-button" : "secondary-button"} onClick={() => setLeaderboardType("multiplayer")}>Multiplayer leaderboard</button>
      </div>
      {leaderboardLoading && <p className="muted">Loading leaderboard…</p>}
      {(() => {
        const rows = leaderboardType === "solo" ? soloLeaderboard : multiLeaderboard;
        return rows.length ? <section className="team-progress-panel">
          <div className="card-kicker">{leaderboardType === "solo" ? "TOTAL SOLO POINTS · ALL FOUR MODES" : "TOTAL MULTIPLAYER POINTS · TEAM MISSIONS"}</div>
          {rows.map((entry, i) => <div className="team-progress-person" key={entry.id} style={{ padding: "12px 0" }}>
            <span>{i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}.`}</span>
            <b>{entry.name || "Aqua Explorer"}</b><small>{(entry.totalPoints || 0).toLocaleString()} points</small>
          </div>)}
        </section> : !leaderboardLoading ? <div className="leader-empty"><Trophy size={42}/><b>No scores yet</b><span>{leaderboardType === "solo" ? "Complete a solo mission to appear here." : "Complete a multiplayer team adventure to appear here."}</span></div> : null;
      })()}
    </main>}

    {notice && <div
      role="presentation"
      onClick={() => setNotice("")}
      style={{
        position: "fixed", inset: 0, zIndex: 9999,
        display: "flex", alignItems: "center", justifyContent: "center",
        padding: "20px", background: "rgba(3, 18, 31, 0.72)",
        backdropFilter: "blur(5px)"
      }}
    >
      <section
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="notice-dialog-title"
        aria-describedby="notice-dialog-message"
        onClick={event => event.stopPropagation()}
        style={{
          width: "100%", maxWidth: "440px", boxSizing: "border-box",
          padding: "30px 26px 26px", borderRadius: "24px",
          background: "#ffffff", color: "#123047", textAlign: "center",
          boxShadow: "0 24px 80px rgba(0,0,0,0.35)",
          border: "1px solid rgba(255,255,255,0.7)"
        }}
      >
        <div aria-hidden="true" style={{ fontSize: "38px", lineHeight: 1, marginBottom: "14px" }}>⚠️</div>
        <h2 id="notice-dialog-title" style={{ margin: "0 0 10px", fontSize: "22px", lineHeight: 1.3, color: "#123047" }}>
          Please check this
        </h2>
        <p id="notice-dialog-message" style={{ margin: "0 0 24px", fontSize: "16px", lineHeight: 1.6, color: "#456174", overflowWrap: "anywhere" }}>
          {notice}
        </p>
        <button
          type="button"
          autoFocus
          onClick={() => setNotice("")}
          style={{
            border: 0, borderRadius: "12px", padding: "13px 30px",
            minWidth: "130px", background: "#079b91", color: "#ffffff",
            fontSize: "15px", fontWeight: 700, cursor: "pointer"
          }}
        >
          OK, CLOSE
        </button>
      </section>
    </div>}

    <footer><span>© AQUA QUEST · SQ33303 ORNAMENTAL CULTURE</span><span>LEARN RESPONSIBLE ORNAMENTAL FISH KEEPING</span></footer>
  </div>;
}