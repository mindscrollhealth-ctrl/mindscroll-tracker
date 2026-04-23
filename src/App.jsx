import { useState, useEffect } from "react";

const JOURNAL_PROMPTS = [
  ["Did you notice yourself comparing yourself to anyone today? What triggered it?", "How did you feel right before you opened social media?", "Was there a moment today where social media made you feel better or worse about yourself?", "What were you hoping to get from social media today — did you get it?"],
  ["After scrolling, did your mood shift? In what direction?", "Did you post or interact, or mostly just watch? How did that feel different?", "Was there content today that stuck with you — good or bad? Why do you think it did?", "Did you feel like you chose to open social media, or did it happen automatically?"],
  ["What emotions were you avoiding or looking for when you opened social media?", "Did you feel more or less connected to people after using it today?", "Was there a moment you wanted to stop but kept going? What kept you there?", "If you could describe today's social media use in one word, what would it be?"],
  ["Did anything you saw make you feel like your life was lacking something?", "Were there interactions today that felt genuinely good vs. performative?", "Did social media help you relax today, or did it create more noise?", "What's one thing you'd do differently about today's use?"],
  ["Did you use social media to avoid something today? What was it?", "How often did you check without really meaning to?", "Did you feel seen or invisible today on social media?", "Was your use today mostly habitual or intentional?"],
  ["Did any content push you toward upward comparison — feeling like others had more?", "How present were you in real life today vs. online?", "Did you learn something, laugh genuinely, or feel inspired — or was it mostly noise?", "What would today look like if you'd used social media 30 minutes less?"],
  ["Did your use feel compulsive or chosen today?", "Were there moments of genuine connection today online?", "How do you feel about yourself right now compared to before your first scroll today?", "What pattern in your use today do you want to carry forward — or break?"],
];

const PLATFORMS = ["Instagram", "TikTok", "Snapchat", "YouTube", "Twitter/X", "BeReal", "Reddit", "Discord", "Other"];
const MOODS = ["😔 Low", "😐 Neutral", "🙂 Okay", "😊 Good", "😄 Great"];
const MOOD_SCORES = { "😔 Low": 1, "😐 Neutral": 2, "🙂 Okay": 3, "😊 Good": 4, "😄 Great": 5 };

function getDayIndex() {
  return new Date().getDay();
}

function getTodayKey() {
  return new Date().toISOString().split("T")[0];
}

function getWeekEntries(entries) {
  const now = new Date();
  const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
  return entries.filter(e => new Date(e.date) >= weekAgo);
}

// ── Tiny storage helpers using window.storage ──
async function saveUser(user) {
  try { await window.storage.set("ms_user", JSON.stringify(user)); } catch {}
}
async function loadUser() {
  try { const r = await window.storage.get("ms_user"); return r ? JSON.parse(r.value) : null; } catch { return null; }
}
async function saveEntries(entries) {
  try { await window.storage.set("ms_entries", JSON.stringify(entries)); } catch {}
}
async function loadEntries() {
  try { const r = await window.storage.get("ms_entries"); return r ? JSON.parse(r.value) : []; } catch { return []; }
}

// ── Components ──

function Logo() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <div style={{
        width: 32, height: 32, borderRadius: 8,
        background: "linear-gradient(135deg, #6ee7b7, #3b82f6)",
        display: "flex", alignItems: "center", justifyContent: "center",
        fontWeight: 900, fontSize: 16, color: "#0f172a"
      }}>M</div>
      <span style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 18, color: "#f1f5f9", letterSpacing: "-0.3px" }}>
        MindScroll <span style={{ color: "#6ee7b7" }}>Health</span>
      </span>
    </div>
  );
}

function Card({ children, style = {} }) {
  return (
    <div style={{
      background: "rgba(30,41,59,0.8)",
      border: "1px solid rgba(100,116,139,0.25)",
      borderRadius: 16,
      padding: "24px",
      backdropFilter: "blur(8px)",
      ...style
    }}>
      {children}
    </div>
  );
}

function Pill({ children, active, onClick, color }) {
  return (
    <button onClick={onClick} style={{
      padding: "8px 16px", borderRadius: 100,
      border: active ? "none" : "1px solid rgba(100,116,139,0.3)",
      background: active ? (color || "linear-gradient(135deg, #6ee7b7, #3b82f6)") : "rgba(15,23,42,0.5)",
      color: active ? "#0f172a" : "#94a3b8",
      fontWeight: active ? 700 : 400,
      fontSize: 13, cursor: "pointer",
      transition: "all 0.15s ease",
      fontFamily: "'DM Sans', sans-serif"
    }}>{children}</button>
  );
}

function MoodPicker({ value, onChange }) {
  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      {MOODS.map(m => (
        <button key={m} onClick={() => onChange(m)} style={{
          padding: "10px 14px", borderRadius: 12,
          border: value === m ? "2px solid #6ee7b7" : "1px solid rgba(100,116,139,0.25)",
          background: value === m ? "rgba(110,231,183,0.15)" : "rgba(15,23,42,0.5)",
          color: value === m ? "#6ee7b7" : "#94a3b8",
          fontSize: 13, cursor: "pointer", fontFamily: "'DM Sans', sans-serif",
          transition: "all 0.15s"
        }}>{m}</button>
      ))}
    </div>
  );
}

// ── Auth Screen ──
function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [err, setErr] = useState("");

  const inputStyle = {
    width: "100%", padding: "12px 16px", borderRadius: 10,
    border: "1px solid rgba(100,116,139,0.3)",
    background: "rgba(15,23,42,0.6)", color: "#f1f5f9",
    fontSize: 14, fontFamily: "'DM Sans', sans-serif",
    outline: "none", boxSizing: "border-box"
  };

  async function handle() {
    setErr("");
    if (!email || !pass) { setErr("Fill in all fields."); return; }
    if (mode === "signup" && !name) { setErr("Enter your name."); return; }

    if (mode === "signup") {
      const existing = await loadUser();
      if (existing && existing.email === email) { setErr("Account already exists. Log in instead."); return; }
      const user = { name, email, pass, joinedDate: getTodayKey() };
      await saveUser(user);
      onAuth(user);
    } else {
      const user = await loadUser();
      if (!user || user.email !== email || user.pass !== pass) { setErr("Incorrect email or password."); return; }
      onAuth(user);
    }
  }

  return (
    <div style={{
      minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
      background: "#0f172a", padding: 24,
      backgroundImage: "radial-gradient(ellipse at 20% 50%, rgba(59,130,246,0.08) 0%, transparent 60%), radial-gradient(ellipse at 80% 20%, rgba(110,231,183,0.06) 0%, transparent 50%)"
    }}>
      <div style={{ width: "100%", maxWidth: 420 }}>
        <div style={{ textAlign: "center", marginBottom: 36 }}>
          <Logo />
          <p style={{ color: "#94a3b8", fontSize: 14, marginTop: 10, fontFamily: "'DM Serif Display', Georgia, serif", fontStyle: "italic" }}>
            Track your use. Understand your patterns.
          </p>
          <p style={{ color: "#475569", fontSize: 12, marginTop: 8, fontFamily: "'DM Sans', sans-serif", lineHeight: 1.6, maxWidth: 300, margin: "8px auto 0" }}>
            Built on research showing <em>how</em> you use social media matters more than how long. <span style={{ color: "#64748b" }}>(Verduyn et al., 2015; Orben & Przybylski, 2019)</span>
          </p>
        </div>
        <Card>
          <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
            {["login", "signup"].map(m => (
              <button key={m} onClick={() => setMode(m)} style={{
                flex: 1, padding: "10px", borderRadius: 8,
                border: "none",
                background: mode === m ? "rgba(110,231,183,0.15)" : "transparent",
                color: mode === m ? "#6ee7b7" : "#64748b",
                fontWeight: mode === m ? 600 : 400,
                fontSize: 14, cursor: "pointer", fontFamily: "'DM Sans', sans-serif",
                borderBottom: mode === m ? "2px solid #6ee7b7" : "2px solid transparent",
                transition: "all 0.15s"
              }}>{m === "login" ? "Log In" : "Sign Up"}</button>
            ))}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {mode === "signup" && (
              <input placeholder="Your first name" value={name} onChange={e => setName(e.target.value)} style={inputStyle} />
            )}
            <input placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} style={inputStyle} type="email" />
            <input placeholder="Password" value={pass} onChange={e => setPass(e.target.value)} style={inputStyle} type="password" />
            {err && <p style={{ color: "#f87171", fontSize: 13, fontFamily: "'DM Sans', sans-serif" }}>{err}</p>}
            <button onClick={handle} style={{
              padding: "13px", borderRadius: 10, border: "none",
              background: "linear-gradient(135deg, #6ee7b7, #3b82f6)",
              color: "#0f172a", fontWeight: 700, fontSize: 15,
              cursor: "pointer", fontFamily: "'DM Sans', sans-serif",
              marginTop: 4, transition: "opacity 0.15s"
            }}>
              {mode === "login" ? "Log In" : "Create Account"}
            </button>
          </div>
          <p style={{ textAlign: "center", fontSize: 11, color: "#475569", marginTop: 16, fontFamily: "'DM Sans', sans-serif", lineHeight: 1.6 }}>
            Data stays on your device only. This is a psychoeducational tool, not a clinical assessment.
          </p>
        </Card>
      </div>
    </div>
  );
}

// ── Log Session Screen ──
function LogScreen({ onSave, todayLogged }) {
  const [platform, setPlatform] = useState("");
  const [duration, setDuration] = useState("");
  const [useType, setUseType] = useState("");
  const [moodBefore, setMoodBefore] = useState("");
  const [moodAfter, setMoodAfter] = useState("");
  const [comparison, setComparison] = useState("");
  const [timeOfDay, setTimeOfDay] = useState("");
  const [journalAnswers, setJournalAnswers] = useState(["", "", "", ""]);
  const [step, setStep] = useState(0);
  const [saved, setSaved] = useState(false);

  const prompts = JOURNAL_PROMPTS[getDayIndex() % JOURNAL_PROMPTS.length];
  const label = { color: "#94a3b8", fontSize: 12, fontFamily: "'DM Sans', sans-serif", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10, display: "block" };
  const textareaStyle = {
    width: "100%", padding: "12px 14px", borderRadius: 10,
    border: "1px solid rgba(100,116,139,0.25)", background: "rgba(15,23,42,0.5)",
    color: "#f1f5f9", fontSize: 14, fontFamily: "'DM Sans', sans-serif",
    resize: "vertical", minHeight: 80, outline: "none", boxSizing: "border-box", lineHeight: 1.6
  };

  function handleSave() {
    const entry = {
      id: Date.now(),
      date: getTodayKey(),
      platform, duration: parseInt(duration) || 0,
      useType, moodBefore, moodAfter, comparison, timeOfDay,
      journalAnswers,
    };
    onSave(entry);
    setSaved(true);
  }

  if (saved) return (
    <div style={{ textAlign: "center", padding: "60px 24px" }}>
      <div style={{ fontSize: 48, marginBottom: 16 }}>✓</div>
      <h2 style={{ color: "#6ee7b7", fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 24, marginBottom: 8 }}>Session logged.</h2>
      <p style={{ color: "#64748b", fontSize: 14, fontFamily: "'DM Sans', sans-serif" }}>Check your insights to see patterns over time.</p>
    </div>
  );

  const steps = [
    // Step 0 — Session basics
    <div key={0}>
      <h3 style={{ color: "#f1f5f9", fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 20, marginBottom: 20 }}>Log a Session</h3>

      <div style={{ marginBottom: 20 }}>
        <span style={label}>Platform</span>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {PLATFORMS.map(p => <Pill key={p} active={platform === p} onClick={() => setPlatform(p)}>{p}</Pill>)}
        </div>
      </div>

      <div style={{ marginBottom: 20 }}>
        <span style={label}>Duration (minutes)</span>
        <input type="number" placeholder="e.g. 30" value={duration}
          onChange={e => setDuration(e.target.value)}
          style={{
            padding: "11px 14px", borderRadius: 10, border: "1px solid rgba(100,116,139,0.25)",
            background: "rgba(15,23,42,0.5)", color: "#f1f5f9", fontSize: 14,
            fontFamily: "'DM Sans', sans-serif", outline: "none", width: 140, boxSizing: "border-box"
          }} />
      </div>

      <div style={{ marginBottom: 20 }}>
        <span style={label}>Time of Day</span>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {["Morning", "Afternoon", "Evening", "Late Night"].map(t => (
            <Pill key={t} active={timeOfDay === t} onClick={() => setTimeOfDay(t)}>{t}</Pill>
          ))}
        </div>
      </div>

      <div style={{ marginBottom: 20 }}>
        <span style={label}>How were you using it?</span>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
          <Pill active={useType === "passive"} onClick={() => setUseType("passive")} color="#f87171">📜 Passive (scrolling)</Pill>
          <Pill active={useType === "active"} onClick={() => setUseType("active")} color="#6ee7b7">💬 Active (posting/messaging)</Pill>
          <Pill active={useType === "mixed"} onClick={() => setUseType("mixed")}>↔ Mixed</Pill>
        </div>
        <p style={{ fontSize: 11, color: "#475569", fontFamily: "'DM Sans', sans-serif", lineHeight: 1.5 }}>
          Passive use (scrolling without interacting) is more strongly linked to lower well-being than active use. <span style={{ color: "#374151" }}>Verduyn et al. (2015), <em>Journal of Experimental Psychology</em></span>
        </p>
      </div>
    </div>,

    // Step 1 — Mood
    <div key={1}>
      <h3 style={{ color: "#f1f5f9", fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 20, marginBottom: 6 }}>Mood Check</h3>
      <p style={{ color: "#64748b", fontSize: 13, fontFamily: "'DM Sans', sans-serif", marginBottom: 6, lineHeight: 1.6 }}>
        Mood shifts between before and after scrolling are one of the clearest signals of passive use impact.
      </p>
      <p style={{ color: "#374151", fontSize: 11, fontFamily: "'DM Sans', sans-serif", marginBottom: 20, lineHeight: 1.5 }}>
        Research basis: Twenge et al. (2018) found heavier social media use associated with depressive symptoms in 500,000+ adolescents. Valkenburg et al. (2022) found outcomes are highly individualized — your personal pattern matters most.
      </p>
      <div style={{ marginBottom: 20 }}>
        <span style={label}>Mood before opening social media</span>
        <MoodPicker value={moodBefore} onChange={setMoodBefore} />
      </div>
      <div style={{ marginBottom: 20 }}>
        <span style={label}>Mood after your session</span>
        <MoodPicker value={moodAfter} onChange={setMoodAfter} />
      </div>
      <div>
        <span style={label}>Did you notice any comparison moments?</span>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
          {["None", "A little", "Several", "Constant"].map(c => (
            <Pill key={c} active={comparison === c} onClick={() => setComparison(c)}>{c}</Pill>
          ))}
        </div>
        <p style={{ fontSize: 11, color: "#374151", fontFamily: "'DM Sans', sans-serif", lineHeight: 1.5 }}>
          Social Comparison Theory (Festinger, 1954) predicts upward comparison — seeing others as doing better — generates negative affect. Social media curates upward comparison by design.
        </p>
      </div>
    </div>,

    // Step 2 — Journal
    <div key={2}>
      <h3 style={{ color: "#f1f5f9", fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 20, marginBottom: 6 }}>Today's Reflection</h3>
      <p style={{ color: "#64748b", fontSize: 13, fontFamily: "'DM Sans', sans-serif", marginBottom: 20 }}>
        Prompts rotate daily. Answer what feels relevant — skip what doesn't.
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {prompts.map((p, i) => (
          <div key={i}>
            <span style={{ ...label, textTransform: "none", fontSize: 13, letterSpacing: 0, color: "#cbd5e1", marginBottom: 6 }}>{p}</span>
            <textarea value={journalAnswers[i]} onChange={e => {
              const a = [...journalAnswers]; a[i] = e.target.value; setJournalAnswers(a);
            }} style={textareaStyle} placeholder="Write freely..." />
          </div>
        ))}
      </div>
    </div>
  ];

  return (
    <div>
      {/* Progress */}
      <div style={{ display: "flex", gap: 6, marginBottom: 24 }}>
        {steps.map((_, i) => (
          <div key={i} style={{
            height: 3, flex: 1, borderRadius: 2,
            background: i <= step ? "linear-gradient(90deg, #6ee7b7, #3b82f6)" : "rgba(100,116,139,0.2)",
            transition: "background 0.3s"
          }} />
        ))}
      </div>

      {steps[step]}

      <div style={{ display: "flex", gap: 10, marginTop: 24 }}>
        {step > 0 && (
          <button onClick={() => setStep(s => s - 1)} style={{
            flex: 1, padding: "12px", borderRadius: 10, border: "1px solid rgba(100,116,139,0.3)",
            background: "transparent", color: "#94a3b8", fontSize: 14,
            cursor: "pointer", fontFamily: "'DM Sans', sans-serif"
          }}>← Back</button>
        )}
        {step < steps.length - 1 ? (
          <button onClick={() => setStep(s => s + 1)} style={{
            flex: 2, padding: "12px", borderRadius: 10, border: "none",
            background: "linear-gradient(135deg, #6ee7b7, #3b82f6)",
            color: "#0f172a", fontWeight: 700, fontSize: 14,
            cursor: "pointer", fontFamily: "'DM Sans', sans-serif"
          }}>Continue →</button>
        ) : (
          <button onClick={handleSave} style={{
            flex: 2, padding: "12px", borderRadius: 10, border: "none",
            background: "linear-gradient(135deg, #6ee7b7, #3b82f6)",
            color: "#0f172a", fontWeight: 700, fontSize: 14,
            cursor: "pointer", fontFamily: "'DM Sans', sans-serif"
          }}>Save Session ✓</button>
        )}
      </div>
    </div>
  );
}

// ── Insights Screen ──
function InsightsScreen({ entries }) {
  const week = getWeekEntries(entries);

  function avg(arr) { return arr.length ? (arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1) : null; }

  const moodBeforeScores = week.filter(e => e.moodBefore).map(e => MOOD_SCORES[e.moodBefore]);
  const moodAfterScores = week.filter(e => e.moodAfter).map(e => MOOD_SCORES[e.moodAfter]);
  const avgBefore = avg(moodBeforeScores);
  const avgAfter = avg(moodAfterScores);
  const moodDelta = avgBefore && avgAfter ? (avgAfter - avgBefore).toFixed(1) : null;

  const passiveSessions = week.filter(e => e.useType === "passive").length;
  const activeSessions = week.filter(e => e.useType === "active").length;
  const totalSessions = week.length;

  const platformCounts = {};
  week.forEach(e => { if (e.platform) platformCounts[e.platform] = (platformCounts[e.platform] || 0) + 1; });
  const topPlatform = Object.entries(platformCounts).sort((a, b) => b[1] - a[1])[0];

  const comparisonMap = { "None": 0, "A little": 1, "Several": 2, "Constant": 3 };
  const compScores = week.filter(e => e.comparison).map(e => comparisonMap[e.comparison]);
  const avgComp = avg(compScores);

  const totalMinutes = week.reduce((s, e) => s + (e.duration || 0), 0);

  // Streak
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 30; i++) {
    const d = new Date(today - i * 86400000).toISOString().split("T")[0];
    if (entries.find(e => e.date === d)) streak++;
    else break;
  }

  // Mood trend by day (last 7)
  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today - (6 - i) * 86400000).toISOString().split("T")[0];
    const dayEntries = entries.filter(e => e.date === d);
    const afterScores = dayEntries.filter(e => e.moodAfter).map(e => MOOD_SCORES[e.moodAfter]);
    const passiveCount = dayEntries.filter(e => e.useType === "passive").length;
    return {
      label: new Date(d).toLocaleDateString("en-US", { weekday: "short" }),
      mood: afterScores.length ? afterScores.reduce((a, b) => a + b) / afterScores.length : null,
      passive: passiveCount
    };
  });

  const chartH = 80;
  const chartW = 280;

  function StatCard({ label, value, sub, accent = "#6ee7b7" }) {
    return (
      <div style={{
        background: "rgba(15,23,42,0.6)", border: "1px solid rgba(100,116,139,0.2)",
        borderRadius: 12, padding: "16px 18px"
      }}>
        <div style={{ color: "#64748b", fontSize: 11, fontFamily: "'DM Sans', sans-serif", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>{label}</div>
        <div style={{ color: accent, fontSize: 26, fontWeight: 700, fontFamily: "'DM Serif Display', Georgia, serif" }}>{value ?? "—"}</div>
        {sub && <div style={{ color: "#475569", fontSize: 12, fontFamily: "'DM Sans', sans-serif", marginTop: 2 }}>{sub}</div>}
      </div>
    );
  }

  if (entries.length === 0) return (
    <div style={{ textAlign: "center", padding: "60px 0" }}>
      <div style={{ fontSize: 40, marginBottom: 12 }}>📊</div>
      <h3 style={{ color: "#f1f5f9", fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 20 }}>No data yet</h3>
      <p style={{ color: "#64748b", fontSize: 14, fontFamily: "'DM Sans', sans-serif", marginTop: 8 }}>Log your first session to start seeing patterns.</p>
    </div>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div>
        <h3 style={{ color: "#f1f5f9", fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 20, marginBottom: 4 }}>Your Insights</h3>
        <p style={{ color: "#64748b", fontSize: 13, fontFamily: "'DM Sans', sans-serif" }}>Last 7 days · {totalSessions} sessions logged</p>
      </div>

      {/* Stat Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <StatCard label="Streak" value={`${streak}d`} sub="consecutive days" accent="#6ee7b7" />
        <StatCard label="Total Time" value={`${totalMinutes}m`} sub="this week" accent="#3b82f6" />
        <StatCard label="Mood Shift" value={moodDelta ? (moodDelta > 0 ? `+${moodDelta}` : moodDelta) : "—"} sub="avg after vs before" accent={moodDelta < 0 ? "#f87171" : "#6ee7b7"} />
        <StatCard label="Comparisons" value={avgComp ? ["None","Low","Some","High"][Math.round(avgComp)] : "—"} sub="avg this week" accent="#f59e0b" />
      </div>

      {/* Passive vs Active */}
      <Card style={{ padding: "18px 20px" }}>
        <div style={{ color: "#94a3b8", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", fontFamily: "'DM Sans', sans-serif", marginBottom: 12 }}>Passive vs Active Use</div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
          <div style={{ flex: passiveSessions || 1, height: 10, borderRadius: "6px 0 0 6px", background: "#f87171" }} />
          <div style={{ flex: activeSessions || 1, height: 10, borderRadius: "0 6px 6px 0", background: "#6ee7b7" }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#64748b", fontFamily: "'DM Sans', sans-serif" }}>
          <span><span style={{ color: "#f87171" }}>●</span> Passive: {passiveSessions}</span>
          <span><span style={{ color: "#6ee7b7" }}>●</span> Active: {activeSessions}</span>
        </div>
        {passiveSessions > activeSessions && (
          <p style={{ color: "#f87171", fontSize: 12, marginTop: 10, fontFamily: "'DM Sans', sans-serif", lineHeight: 1.5 }}>
            Research shows passive use is more strongly linked to mood dips than active use — consider shifting toward more intentional interaction. <span style={{ color: "#6b7280" }}>(Verduyn et al., 2015)</span>
          </p>
        )}
      </Card>

      {/* Mood + Passive Trend Chart */}
      <Card style={{ padding: "18px 20px" }}>
        <div style={{ color: "#94a3b8", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", fontFamily: "'DM Sans', sans-serif", marginBottom: 14 }}>Mood After Scrolling — 7 Days</div>
        <svg width="100%" viewBox={`0 0 ${chartW} ${chartH + 24}`} style={{ overflow: "visible" }}>
          {/* Grid lines */}
          {[1, 2, 3, 4, 5].map(v => (
            <line key={v} x1={0} x2={chartW} y1={chartH - ((v - 1) / 4) * chartH} y2={chartH - ((v - 1) / 4) * chartH}
              stroke="rgba(100,116,139,0.1)" strokeWidth={1} />
          ))}
          {/* Mood line */}
          {last7.map((d, i) => {
            if (!d.mood) return null;
            const x = (i / 6) * chartW;
            const y = chartH - ((d.mood - 1) / 4) * chartH;
            const next = last7[i + 1];
            return (
              <g key={i}>
                {next?.mood && (
                  <line x1={x} y1={y} x2={(((i + 1) / 6) * chartW)} y2={chartH - ((next.mood - 1) / 4) * chartH}
                    stroke="#6ee7b7" strokeWidth={2} strokeLinecap="round" />
                )}
                <circle cx={x} cy={y} r={4} fill="#6ee7b7" />
                {/* Passive dots */}
                {d.passive > 0 && <circle cx={x} cy={y} r={7} fill="none" stroke="#f87171" strokeWidth={1.5} opacity={0.6} />}
              </g>
            );
          })}
          {/* X labels */}
          {last7.map((d, i) => (
            <text key={i} x={(i / 6) * chartW} y={chartH + 18} textAnchor="middle"
              fill="#475569" fontSize={10} fontFamily="'DM Sans', sans-serif">{d.label}</text>
          ))}
        </svg>
        <div style={{ display: "flex", gap: 16, marginTop: 4, fontSize: 11, color: "#475569", fontFamily: "'DM Sans', sans-serif" }}>
          <span><span style={{ color: "#6ee7b7" }}>●</span> Mood after</span>
          <span><span style={{ color: "#f87171" }}>○</span> Passive session day</span>
        </div>
      </Card>

      {/* Platform breakdown */}
      {topPlatform && (
        <Card style={{ padding: "18px 20px" }}>
          <div style={{ color: "#94a3b8", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", fontFamily: "'DM Sans', sans-serif", marginBottom: 12 }}>Platform Breakdown</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {Object.entries(platformCounts).sort((a, b) => b[1] - a[1]).map(([p, c]) => (
              <div key={p} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ color: "#cbd5e1", fontSize: 13, fontFamily: "'DM Sans', sans-serif", width: 90 }}>{p}</span>
                <div style={{ flex: 1, height: 6, borderRadius: 3, background: "rgba(100,116,139,0.2)", overflow: "hidden" }}>
                  <div style={{ width: `${(c / totalSessions) * 100}%`, height: "100%", background: "linear-gradient(90deg, #6ee7b7, #3b82f6)", borderRadius: 3 }} />
                </div>
                <span style={{ color: "#64748b", fontSize: 12, fontFamily: "'DM Sans', sans-serif", width: 20, textAlign: "right" }}>{c}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Weekly summary insight */}
      <Card style={{ padding: "18px 20px", borderColor: "rgba(110,231,183,0.2)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <div style={{ color: "#6ee7b7", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", fontFamily: "'DM Sans', sans-serif" }}>Weekly Insight</div>
          <div style={{ color: "#374151", fontSize: 10, fontFamily: "'DM Sans', sans-serif" }}>MindScroll Health</div>
        </div>
        <p style={{ color: "#cbd5e1", fontSize: 14, fontFamily: "'DM Sans', sans-serif", lineHeight: 1.7, margin: 0 }}>
          {moodDelta < 0
            ? `Your mood tends to dip after social media sessions this week (avg ${moodDelta} shift). Research suggests this pattern is most common with passive, comparison-heavy use — check your ratio above. `
            : moodDelta > 0
            ? `Your mood has been trending upward after sessions this week (+${moodDelta} avg shift). This often reflects more active, intentional use — keep noting what interactions feel genuinely good. `
            : `Log a few more sessions to generate a personalized insight. Mood before vs. after is the most telling signal in the research. `}
          <span style={{ color: "#374151", fontSize: 12 }}>
            {moodDelta !== null ? "(Verduyn et al., 2015; Valkenburg et al., 2022)" : ""}
          </span>
        </p>
        <p style={{ color: "#374151", fontSize: 11, fontFamily: "'DM Sans', sans-serif", marginTop: 10, lineHeight: 1.5 }}>
          Note: Effects of social media on well-being are small on average but concentrated among vulnerable individuals. Your pattern matters more than population averages. <span style={{ color: "#4b5563" }}>(Orben & Przybylski, 2019; U.S. Surgeon General Advisory, 2023)</span>
        </p>
      </Card>
    </div>
  );
}

// ── History Screen ──
function HistoryScreen({ entries }) {
  if (!entries.length) return (
    <div style={{ textAlign: "center", padding: "60px 0", color: "#64748b", fontFamily: "'DM Sans', sans-serif" }}>No entries yet.</div>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <h3 style={{ color: "#f1f5f9", fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 20, marginBottom: 4 }}>Session History</h3>
      {[...entries].reverse().map(e => (
        <div key={e.id} style={{
          background: "rgba(15,23,42,0.6)", border: "1px solid rgba(100,116,139,0.2)",
          borderRadius: 12, padding: "14px 16px"
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 }}>
            <div>
              <span style={{ color: "#f1f5f9", fontWeight: 600, fontSize: 14, fontFamily: "'DM Sans', sans-serif" }}>{e.platform || "Unknown"}</span>
              <span style={{ color: "#64748b", fontSize: 13, marginLeft: 8, fontFamily: "'DM Sans', sans-serif" }}>{e.duration}min · {e.timeOfDay}</span>
            </div>
            <span style={{
              fontSize: 11, padding: "3px 8px", borderRadius: 6, fontFamily: "'DM Sans', sans-serif",
              background: e.useType === "passive" ? "rgba(248,113,113,0.15)" : "rgba(110,231,183,0.15)",
              color: e.useType === "passive" ? "#f87171" : "#6ee7b7"
            }}>{e.useType}</span>
          </div>
          <div style={{ display: "flex", gap: 10, fontSize: 12, color: "#64748b", fontFamily: "'DM Sans', sans-serif" }}>
            <span>Before: {e.moodBefore}</span>
            <span>→</span>
            <span>After: {e.moodAfter}</span>
            <span>· Comparisons: {e.comparison}</span>
          </div>
          <div style={{ color: "#475569", fontSize: 12, fontFamily: "'DM Sans', sans-serif", marginTop: 6 }}>{e.date}</div>
        </div>
      ))}
    </div>
  );
}

// ── Main App ──
export default function App() {
  const [user, setUser] = useState(null);
  const [entries, setEntries] = useState([]);
  const [tab, setTab] = useState("log");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function init() {
      const u = await loadUser();
      const e = await loadEntries();
      if (u) setUser(u);
      setEntries(e);
      setLoading(false);
    }
    init();
  }, []);

  async function handleSaveEntry(entry) {
    const updated = [...entries, entry];
    setEntries(updated);
    await saveEntries(updated);
    setTab("insights");
  }

  if (loading) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#0f172a" }}>
      <div style={{ color: "#6ee7b7", fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 18 }}>Loading...</div>
    </div>
  );

  if (!user) return <AuthScreen onAuth={u => { setUser(u); setTab("log"); }} />;

  const todayLogged = entries.some(e => e.date === getTodayKey());
  const tabs = [
    { id: "log", label: "Log" },
    { id: "insights", label: "Insights" },
    { id: "history", label: "History" },
  ];

  return (
    <div style={{
      minHeight: "100vh", background: "#0f172a",
      backgroundImage: "radial-gradient(ellipse at 20% 0%, rgba(59,130,246,0.07) 0%, transparent 50%), radial-gradient(ellipse at 80% 100%, rgba(110,231,183,0.05) 0%, transparent 50%)"
    }}>
      {/* Header */}
      <div style={{
        position: "sticky", top: 0, zIndex: 10,
        background: "rgba(15,23,42,0.85)", backdropFilter: "blur(12px)",
        borderBottom: "1px solid rgba(100,116,139,0.15)",
        padding: "14px 20px",
        display: "flex", justifyContent: "space-between", alignItems: "center"
      }}>
        <Logo />
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ color: "#64748b", fontSize: 13, fontFamily: "'DM Sans', sans-serif" }}>
            {user.name}
          </span>
          <button onClick={() => setUser(null)} style={{
            padding: "5px 10px", borderRadius: 6, border: "1px solid rgba(100,116,139,0.3)",
            background: "transparent", color: "#64748b", fontSize: 12,
            cursor: "pointer", fontFamily: "'DM Sans', sans-serif"
          }}>Log out</button>
        </div>
      </div>

      {/* Content */}
      <div style={{ maxWidth: 480, margin: "0 auto", padding: "20px 16px 120px" }}>
        {tab === "log" && <LogScreen onSave={handleSaveEntry} todayLogged={todayLogged} />}
        {tab === "insights" && <InsightsScreen entries={entries} />}
        {tab === "history" && <HistoryScreen entries={entries} />}
        <div style={{ marginTop: 32, paddingTop: 20, borderTop: "1px solid rgba(100,116,139,0.1)", textAlign: "center" }}>
          <p style={{ color: "#374151", fontSize: 11, fontFamily: "'DM Sans', sans-serif", lineHeight: 1.7 }}>
            MindScroll Health · mindscroll-health.org<br />
            Psychoeducational tool. Not a clinical assessment.<br />
            Data stored locally on your device only.
          </p>
        </div>
      </div>

      {/* Bottom Nav */}
      <div style={{
        position: "fixed", bottom: 0, left: 0, right: 0,
        background: "rgba(15,23,42,0.95)", backdropFilter: "blur(12px)",
        borderTop: "1px solid rgba(100,116,139,0.15)",
        display: "flex", justifyContent: "center"
      }}>
        <div style={{ display: "flex", width: "100%", maxWidth: 480 }}>
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{
              flex: 1, padding: "14px 0",
              background: "transparent", border: "none",
              color: tab === t.id ? "#6ee7b7" : "#475569",
              fontSize: 13, fontWeight: tab === t.id ? 600 : 400,
              cursor: "pointer", fontFamily: "'DM Sans', sans-serif",
              borderTop: tab === t.id ? "2px solid #6ee7b7" : "2px solid transparent",
              transition: "all 0.15s"
            }}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=DM+Sans:wght@400;500;600;700&display=swap');
        * { margin: 0; padding: 0; box-sizing: border-box; }
        input::placeholder, textarea::placeholder { color: #475569; }
        input::-webkit-outer-spin-button, input::-webkit-inner-spin-button { -webkit-appearance: none; }
        scrollbar-width: thin; scrollbar-color: rgba(100,116,139,0.3) transparent;
      `}</style>
    </div>
  );
}
