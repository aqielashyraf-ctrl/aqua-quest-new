import React, { useEffect, useMemo, useState } from "react";
import { Fish, Waves, Trophy, Users, Leaf, FlaskConical, Search, Volume2, ArrowLeft, RotateCcw, Sparkles, ShieldCheck, Clock3, Crown, Copy, LogIn, Plus, CheckCircle2 } from "lucide-react";
import { db, firebaseReady, getPlayerId } from "./firebase";
import { ref, get, set, update, onValue } from "firebase/database";

const MODES = [
  { id: "detective", title: "Fish Detective", subtitle: "Spot the clues. Identify the fish.", icon: Search, color: "violet", tag: "IDENTIFY" },
  { id: "rescue", title: "Aquarium Rescue", subtitle: "Choose the safest action for fish.", icon: Leaf, color: "green", tag: "PROTECT" },
  { id: "master", title: "Fish Master Challenge", subtitle: "Beat the clock and build a streak.", icon: Trophy, color: "gold", tag: "CHALLENGE" },
  { id: "lab", title: "Breeding Lab", subtitle: "Learn how captive-bred fish are raised.", icon: FlaskConical, color: "blue", tag: "DISCOVER" }
];

const QUESTIONS = {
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

function makeCode() { return Math.random().toString(36).slice(2, 8).toUpperCase(); }

export default function App() {
  const [page, setPage] = useState("home");
  const [nickname, setNickname] = useState("");
  const [mode, setMode] = useState("detective");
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

  const questions = QUESTIONS[mode] || QUESTIONS.detective;
  const question = questions[index];
  const playerName = nickname.trim() || "Aqua Explorer";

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
      await set(ref(db, `aquaQuestNew/rooms/${code}`), {
        code, status: "lobby", createdAt: Date.now(),
        players: { [uid]: { name: playerName, score: 0, joinedAt: Date.now() } }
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
      await set(ref(db, `aquaQuestNew/rooms/${code}/players/${uid}`), { name: playerName, score: 0, joinedAt: Date.now() });
      setPlayerId(uid); setRoomCode(code); setNotice(""); setPage("lobby");
    } catch (e) { setNotice(e.message); }
    setBusy(false);
  }

  async function startGame() {
    if (db && roomCode) await update(ref(db, `aquaQuestNew/rooms/${roomCode}`), { status: "playing", mode });
    setMode(mode); startMode(mode);
  }

  function startMode(id) {
    setMode(id); setIndex(0); setScore(0); setStreak(0); setChosen(null); setFinished(false); setPage("game");
  }

  async function answer(i) {
    if (chosen !== null) return;
    setChosen(i);
    const correct = i === question.correct;
    const newScore = score + (correct ? 100 + streak * 20 : 0);
    const newStreak = correct ? streak + 1 : 0;
    setScore(newScore); setStreak(newStreak);
    if (db && roomCode && playerId) {
      update(ref(db, `aquaQuestNew/rooms/${roomCode}/players/${playerId}`), { score: newScore, name: playerName }).catch(() => {});
    }
  }

  function nextQuestion() {
    if (index + 1 >= questions.length) { setFinished(true); setPage("result"); }
    else { setIndex(index + 1); setChosen(null); }
  }

  function resetHome() {
    setPage("home"); setRoomCode(""); setRoom(null); setNotice(""); setChosen(null);
  }

  const sortedPlayers = useMemo(() => Object.values(room?.players || {}).sort((a,b) => (b.score || 0) - (a.score || 0)), [room]);

  return <div className="app-shell">
    <header className="topbar">
      <button className="brand" onClick={resetHome}><span className="brand-mark"><Fish size={25}/></span><span>AQUA <b>QUEST</b><small>ORNAMENTAL FISH ADVENTURE</small></span></button>
      <div className="top-actions"><span className="theme-pill"><Waves size={15}/> WILD-CAUGHT vs CAPTIVE-BRED</span><button className="icon-button" title="Leaderboard" onClick={() => setPage("leaderboard")}><Trophy/></button></div>
    </header>

    {page === "home" && <main className="home-layout">
      <section className="hero">
        <div className="eyebrow"><Sparkles size={15}/> THE ORNAMENTAL FISH ADVENTURE</div>
        <h1>Discover the fish.<br/><em>Protect their future.</em></h1>
        <p>Explore the differences between wild-caught and captive-bred ornamental fish through interactive missions and friendly challenges.</p>
        <div className="stats"><span><Clock3/> 5 questions per mission</span><span><Users/> 2–4 players online</span><span><Trophy/> Earn points & streaks</span></div>
      </section>

      <div className="home-panels">
        <section className="entry-card">
          <div className="card-kicker">01 / PLAYER ENTRY</div>
          <h2>Enter the quest</h2>
          <p>Choose a nickname to begin your underwater adventure.</p>
          <input value={nickname} onChange={e => setNickname(e.target.value)} placeholder="Your nickname..." maxLength={18}/>
          <button className="primary-button" onClick={() => nickname.trim() ? setPage("modes") : setNotice("Please enter your nickname first.")}>Explore game modes <span>→</span></button>
          <div className="split"><span/> OR <span/></div>
          <div className="room-actions">
            <button className="secondary-button" disabled={busy} onClick={createRoom}><Plus size={18}/> Create online room</button>
            <div className="join-row"><input value={roomCode} onChange={e => setRoomCode(e.target.value)} placeholder="6-digit room code" maxLength={6}/><button onClick={joinRoom} disabled={busy}><LogIn size={17}/> Join</button></div>
          </div>
          {notice && <div className="notice">{notice}</div>}
          <small className="muted">{firebaseReady ? "Online multiplayer is configured." : "Solo game works now. Online rooms activate after Firebase setup."}</small>
        </section>

        <section className="group-card">
          <div className="card-kicker">OUR TEAM / GROUP 1</div>
          <h2>SQ33303 Ornamental Culture</h2>
          <p className="group-intro">Wild-Caught vs Captive-Bred Ornamental Fish</p>
          <div className="group-member"><span>01</span><b>Mohd Aqiel Asyhraf</b><small>YS23210005</small></div>
          <div className="group-member"><span>02</span><b>Liyana Farina Mohammed</b><small>YS23210008</small></div>
          <div className="group-member"><span>03</span><b>Jeremy Smith Yunsai</b><small>YS23210015</small></div>
          <div className="group-member"><span>04</span><b>Mohammad Fazree Roslee</b><small>YS23210018</small></div>
          <div className="group-foot">LEARN · EXPLORE · PROTECT AQUATIC LIFE</div>
        </section>
      </div>

      <section className="feature-card">
        <div className="fish-illustration"><div className="bubble b1"/><div className="bubble b2"/><div className="big-fish">🐠</div><div className="small-fish">🐟</div></div>
        <div className="feature-caption">EXPLORE · LEARN · COMPETE</div>
        <div className="compare"><div><span>🌊</span><b>WILD-CAUGHT</b><small>Collected from natural habitats</small></div><div className="vs">VS</div><div><span>🫧</span><b>CAPTIVE-BRED</b><small>Born and raised under human care</small></div></div>
      </section>
    </main>}

    {page === "modes" && <main className="content-page">
      <button className="back-button" onClick={() => setPage("home")}><ArrowLeft size={17}/> Back home</button>
      <div className="section-heading"><div className="eyebrow">02 / CHOOSE YOUR MISSION</div><h1>Ready, {playerName}?</h1><p>Choose a game mode and collect knowledge points.</p></div>
      <div className="mode-grid">{MODES.map(m => { const Icon = m.icon; return <button className={`mode-card ${m.color}`} key={m.id} onClick={() => startMode(m.id)}><div className="mode-icon"><Icon size={30}/></div><span className="mode-tag">{m.tag}</span><h3>{m.title}</h3><p>{m.subtitle}</p><span className="play-link">Play mission <b>→</b></span></button>; })}</div>
    </main>}

    {page === "lobby" && <main className="content-page narrow">
      <div className="eyebrow">ONLINE MULTIPLAYER ROOM</div><h1>Waiting for explorers</h1><p>Share this code with your friends. Up to 4 players can join.</p>
      <div className="code-panel"><small>YOUR ROOM CODE</small><strong>{roomCode}</strong><button onClick={() => navigator.clipboard?.writeText(roomCode)}><Copy size={16}/> Copy code</button></div>
      <div className="player-list">{sortedPlayers.map((p,i) => <div className="player-row" key={i}><span className="avatar">{p.name?.slice(0,1)?.toUpperCase()}</span><b>{p.name}</b><span>{i===0 ? "Room host" : "Joined"}</span></div>)}</div>
      <button className="primary-button" onClick={() => startGame()}><Fish size={18}/> Start a mission</button>
      <button className="back-button centered" onClick={resetHome}>Leave room</button>
    </main>}

    {page === "game" && question && <main className="game-page">
      <div className="game-top"><button className="back-button" onClick={() => setPage("modes")}><ArrowLeft size={17}/> Exit mission</button><div className="progress-label">QUESTION {index+1} / {questions.length}</div><div className="score-chip"><Trophy size={16}/> {score} PTS</div></div>
      <div className="progress-track"><div style={{width: `${((index+1)/questions.length)*100}%`}}/></div>
      <div className="question-card"><div className="question-icon">{mode === "rescue" ? "🌿" : mode === "lab" ? "🧬" : mode === "master" ? "🏆" : "🔎"}</div><div className="eyebrow">{MODES.find(m=>m.id===mode)?.title}</div><h2>{question.q}</h2>
        <div className="answer-list">{question.a.map((a,i) => <button key={i} disabled={chosen!==null} className={`answer-option ${chosen===i ? (i===question.correct ? "correct" : "wrong") : chosen!==null && i===question.correct ? "reveal" : ""}`} onClick={() => answer(i)}><span className="answer-letter">{String.fromCharCode(65+i)}</span>{a}{chosen===i && (i===question.correct ? <CheckCircle2/> : "✕")}</button>)}</div>
        {chosen!==null && <div className={`explanation ${chosen===question.correct ? "good" : "try-again"}`}><b>{chosen===question.correct ? "Correct! + points" : "Good try — learn this clue"}</b><p>{question.why}</p><button onClick={nextQuestion}>{index+1===questions.length ? "See results" : "Next question"} →</button></div>}
      </div>
    </main>}

    {page === "result" && <main className="content-page narrow result-page"><div className="result-medal">🏆</div><div className="eyebrow">MISSION COMPLETE</div><h1>Great exploring, {playerName}!</h1><div className="result-score">{score}<small>POINTS</small></div><p>You completed the {MODES.find(m=>m.id===mode)?.title} mission.</p><div className="result-stats"><div><b>{questions.length}</b><small>Questions</small></div><div><b>{score/100}</b><small>Correct answers (score units)</small></div><div><b>{streak}</b><small>Final streak</small></div></div><button className="primary-button" onClick={() => startMode(mode)}><RotateCcw size={17}/> Play again</button><button className="secondary-button" onClick={() => setPage("modes")}>Choose another mode</button><button className="back-button centered" onClick={resetHome}>Back to home</button></main>}

    {page === "leaderboard" && <main className="content-page narrow"><button className="back-button" onClick={resetHome}><ArrowLeft size={17}/> Back home</button><div className="eyebrow">AQUA QUEST RANKINGS</div><h1><Crown size={30}/> Leaderboard</h1><p>Scores from your current online room appear in the room lobby.</p><div className="leader-empty"><Trophy size={42}/><b>Your leaderboard starts here</b><span>Play a mission to earn points and build your record.</span></div></main>}

    <footer><span>© AQUA QUEST · SQ33303 ORNAMENTAL CULTURE</span><span>LEARN RESPONSIBLE ORNAMENTAL FISH KEEPING</span></footer>
  </div>;
}