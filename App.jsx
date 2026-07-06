import { useState, useEffect, useMemo } from "react";
import {
  Dumbbell,
  Plus,
  Trash2,
  TrendingUp,
  CalendarDays,
  LogOut,
  ChevronRight,
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { supabase } from "./supabaseClient";

const ACCENT = "#C6FF3D";
const BG = "#121317";
const SURFACE = "#1B1D23";
const SURFACE_2 = "#22252C";
const TEXT = "#F2F3EF";
const MUTED = "#8B8F98";

const DAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

export default function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("dashboard");
  const [workouts, setWorkouts] = useState([]);
  const [plan, setPlan] = useState({});

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;
    loadWorkouts();
    loadPlan();
  }, [session]);

  const loadWorkouts = async () => {
    const { data, error } = await supabase
      .from("workouts")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error) setWorkouts(data || []);
  };

  const loadPlan = async () => {
    const { data, error } = await supabase.from("plans").select("*");
    if (!error) {
      const map = {};
      (data || []).forEach((row) => {
        map[row.day] = row;
      });
      setPlan(map);
    }
  };

  const logout = async () => {
    await supabase.auth.signOut();
  };

  if (loading) {
    return (
      <div style={{ ...styles.page, alignItems: "center", justifyContent: "center" }}>
        <div style={{ color: MUTED, fontSize: 14 }}>Lädt…</div>
      </div>
    );
  }

  if (!session) {
    return <AuthScreen />;
  }

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <TopBar email={session.user.email} onLogout={logout} />
        <TabBar tab={tab} setTab={setTab} />
        {tab === "dashboard" && <Dashboard workouts={workouts} plan={plan} />}
        {tab === "log" && (
          <LogWorkout
            workouts={workouts}
            userId={session.user.id}
            onChange={loadWorkouts}
          />
        )}
        {tab === "plan" && (
          <PlanEditor plan={plan} userId={session.user.id} onChange={loadPlan} />
        )}
        {tab === "progress" && <Progress workouts={workouts} />}
      </div>
    </div>
  );
}

function AuthScreen() {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError("");
    setInfo("");
    if (!email.trim() || password.length < 6) {
      setError("E-Mail eingeben und Passwort mit mind. 6 Zeichen wählen.");
      return;
    }
    setBusy(true);
    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setError(error.message);
    } else {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) setError(error.message);
      else setInfo("Konto erstellt. Falls Bestätigung nötig ist, schau in dein E-Mail-Postfach.");
    }
    setBusy(false);
  };

  return (
    <div style={{ ...styles.page, alignItems: "center", justifyContent: "center" }}>
      <div style={{ maxWidth: 360, width: "100%", padding: 24 }}>
        <div style={styles.logoRow}>
          <Dumbbell size={28} color={ACCENT} strokeWidth={2.2} />
          <span style={styles.logoText}>IRON LOG</span>
        </div>
        <p style={{ color: MUTED, fontSize: 14, marginBottom: 20, lineHeight: 1.5 }}>
          {mode === "login" ? "Melde dich mit deinem Konto an." : "Erstelle ein neues Konto."}
        </p>
        <input
          style={styles.loginInput}
          placeholder="E-Mail"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          style={styles.loginInput}
          placeholder="Passwort (mind. 6 Zeichen)"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
        />
        {error && <div style={styles.errorText}>{error}</div>}
        {info && <div style={styles.infoText}>{info}</div>}
        <button style={styles.primaryBtn} onClick={submit} disabled={busy}>
          {mode === "login" ? "Anmelden" : "Registrieren"} <ChevronRight size={16} />
        </button>
        <button
          style={styles.linkBtn}
          onClick={() => {
            setMode(mode === "login" ? "signup" : "login");
            setError("");
            setInfo("");
          }}
        >
          {mode === "login" ? "Noch kein Konto? Registrieren" : "Schon ein Konto? Anmelden"}
        </button>
      </div>
    </div>
  );
}

function TopBar({ email, onLogout }) {
  return (
    <div style={styles.topBar}>
      <div style={styles.logoRow}>
        <Dumbbell size={22} color={ACCENT} strokeWidth={2.2} />
        <span style={styles.logoText}>IRON LOG</span>
      </div>
      <button style={styles.logoutBtn} onClick={onLogout}>
        {email} <LogOut size={13} />
      </button>
    </div>
  );
}

function TabBar({ tab, setTab }) {
  const tabs = [
    { id: "dashboard", label: "Übersicht" },
    { id: "log", label: "Workout" },
    { id: "plan", label: "Plan" },
    { id: "progress", label: "Fortschritt" },
  ];
  return (
    <div style={styles.tabBar}>
      {tabs.map((t) => (
        <button
          key={t.id}
          onClick={() => setTab(t.id)}
          style={{
            ...styles.tabBtn,
            color: tab === t.id ? BG : MUTED,
            background: tab === t.id ? ACCENT : "transparent",
          }}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

function Dashboard({ workouts, plan }) {
  const totalSets = workouts.reduce((acc, w) => acc + (w.sets?.length || 0), 0);
  const lastWorkout = workouts[0];
  const todayIdx = new Date().getDay();
  const dayKey = DAYS[(todayIdx + 6) % 7];
  const todayPlan = plan[dayKey]?.exercises || [];

  const heaviestLift = useMemo(() => {
    let best = null;
    workouts.forEach((w) =>
      (w.sets || []).forEach((s) => {
        if (!best || s.weight > best.weight) best = { ...s, exercise: w.exercise };
      })
    );
    return best;
  }, [workouts]);

  return (
    <div style={styles.tabContent}>
      <div style={styles.heroCard}>
        <div style={styles.heroLabel}>SÄTZE INSGESAMT</div>
        <div style={styles.heroNumber}>{totalSets}</div>
      </div>

      <div style={styles.statRow}>
        <StatCard label="Workouts geloggt" value={workouts.length} />
        <StatCard
          label="Stärkster Lift"
          value={heaviestLift ? `${heaviestLift.weight}kg` : "–"}
          sub={heaviestLift?.exercise}
        />
      </div>

      <div style={styles.card}>
        <div style={styles.cardTitle}>
          <CalendarDays size={15} /> Heute ({dayKey})
        </div>
        {todayPlan.length === 0 ? (
          <div style={{ color: MUTED, fontSize: 13.5 }}>Kein Plan für heute hinterlegt.</div>
        ) : (
          <ul style={styles.planList}>
            {todayPlan.map((ex, i) => (
              <li key={i} style={styles.planListItem}>{ex}</li>
            ))}
          </ul>
        )}
      </div>

      <div style={styles.card}>
        <div style={styles.cardTitle}>Letztes Workout</div>
        {!lastWorkout ? (
          <div style={{ color: MUTED, fontSize: 13.5 }}>
            Noch kein Workout geloggt. Leg unter „Workout" los.
          </div>
        ) : (
          <div>
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>{lastWorkout.exercise}</div>
            <div style={{ color: MUTED, fontSize: 13 }}>
              {new Date(lastWorkout.created_at).toLocaleDateString("de-DE")} · {lastWorkout.sets.length} Sätze
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value, sub }) {
  return (
    <div style={styles.statCard}>
      <div style={{ fontSize: 22, fontWeight: 800, color: TEXT }}>{value}</div>
      <div style={{ fontSize: 12, color: MUTED, marginTop: 2 }}>{label}</div>
      {sub && <div style={{ fontSize: 11.5, color: ACCENT, marginTop: 2 }}>{sub}</div>}
    </div>
  );
}

function LogWorkout({ workouts, userId, onChange }) {
  const [exercise, setExercise] = useState("");
  const [sets, setSets] = useState([{ reps: "", weight: "" }]);

  const addSetRow = () => setSets([...sets, { reps: "", weight: "" }]);
  const updateSet = (i, field, val) => {
    setSets(sets.map((s, idx) => (idx === i ? { ...s, [field]: val } : s)));
  };
  const removeSetRow = (i) => setSets(sets.filter((_, idx) => idx !== i));

  const submit = async () => {
    const cleanSets = sets
      .filter((s) => s.reps !== "" && s.weight !== "")
      .map((s) => ({ reps: Number(s.reps), weight: Number(s.weight) }));
    if (!exercise.trim() || cleanSets.length === 0) return;
    await supabase.from("workouts").insert({
      user_id: userId,
      exercise: exercise.trim(),
      sets: cleanSets,
    });
    setExercise("");
    setSets([{ reps: "", weight: "" }]);
    onChange();
  };

  const removeWorkout = async (id) => {
    await supabase.from("workouts").delete().eq("id", id);
    onChange();
  };

  return (
    <div style={styles.tabContent}>
      <div style={styles.card}>
        <div style={styles.cardTitle}>Neue Übung loggen</div>
        <input
          style={styles.input}
          placeholder="Übung, z.B. Bankdrücken"
          value={exercise}
          onChange={(e) => setExercise(e.target.value)}
        />
        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 10 }}>
          {sets.map((s, i) => (
            <div key={i} style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input
                style={{ ...styles.input, flex: 1 }}
                placeholder="Wdh."
                type="number"
                value={s.reps}
                onChange={(e) => updateSet(i, "reps", e.target.value)}
              />
              <input
                style={{ ...styles.input, flex: 1 }}
                placeholder="kg"
                type="number"
                value={s.weight}
                onChange={(e) => updateSet(i, "weight", e.target.value)}
              />
              {sets.length > 1 && (
                <button style={styles.iconBtn} onClick={() => removeSetRow(i)}>
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
        <button style={styles.secondaryBtn} onClick={addSetRow}>
          <Plus size={14} /> Satz hinzufügen
        </button>
        <button style={styles.primaryBtn} onClick={submit}>
          Workout speichern
        </button>
      </div>

      <div style={styles.card}>
        <div style={styles.cardTitle}>Verlauf</div>
        {workouts.length === 0 && <div style={{ color: MUTED, fontSize: 13.5 }}>Noch keine Einträge.</div>}
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {workouts.map((w) => (
            <div key={w.id} style={styles.historyRow}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{w.exercise}</div>
                <div style={{ color: MUTED, fontSize: 12 }}>
                  {new Date(w.created_at).toLocaleDateString("de-DE")} ·{" "}
                  {w.sets.map((s) => `${s.reps}x${s.weight}kg`).join(", ")}
                </div>
              </div>
              <button style={styles.iconBtn} onClick={() => removeWorkout(w.id)}>
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function PlanEditor({ plan, userId, onChange }) {
  const [day, setDay] = useState("Mo");
  const [exercise, setExercise] = useState("");

  const addExercise = async () => {
    if (!exercise.trim()) return;
    const existing = plan[day]?.exercises || [];
    const nextExercises = [...existing, exercise.trim()];
    if (plan[day]) {
      await supabase.from("plans").update({ exercises: nextExercises }).eq("id", plan[day].id);
    } else {
      await supabase.from("plans").insert({ user_id: userId, day, exercises: nextExercises });
    }
    setExercise("");
    onChange();
  };

  const removeExercise = async (d, idx) => {
    const row = plan[d];
    if (!row) return;
    const nextExercises = row.exercises.filter((_, i) => i !== idx);
    await supabase.from("plans").update({ exercises: nextExercises }).eq("id", row.id);
    onChange();
  };

  return (
    <div style={styles.tabContent}>
      <div style={styles.card}>
        <div style={styles.cardTitle}>Übung zum Plan hinzufügen</div>
        <div style={styles.dayRow}>
          {DAYS.map((d) => (
            <button
              key={d}
              onClick={() => setDay(d)}
              style={{
                ...styles.dayChip,
                background: day === d ? ACCENT : SURFACE_2,
                color: day === d ? BG : TEXT,
              }}
            >
              {d}
            </button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <input
            style={{ ...styles.input, flex: 1 }}
            placeholder="z.B. Kniebeugen"
            value={exercise}
            onChange={(e) => setExercise(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addExercise()}
          />
          <button style={styles.iconBtnAccent} onClick={addExercise}>
            <Plus size={16} />
          </button>
        </div>
      </div>

      {DAYS.map((d) => (
        <div key={d} style={styles.card}>
          <div style={styles.cardTitle}>{d}</div>
          {(!plan[d] || plan[d].exercises.length === 0) && (
            <div style={{ color: MUTED, fontSize: 13 }}>Kein Training geplant.</div>
          )}
          <ul style={styles.planList}>
            {(plan[d]?.exercises || []).map((ex, i) => (
              <li key={i} style={styles.planListItem}>
                {ex}
                <button style={styles.iconBtn} onClick={() => removeExercise(d, i)}>
                  <Trash2 size={13} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function Progress({ workouts }) {
  const exercises = useMemo(() => [...new Set(workouts.map((w) => w.exercise))], [workouts]);
  const [selected, setSelected] = useState("");

  useEffect(() => {
    if (!selected && exercises.length > 0) setSelected(exercises[0]);
  }, [exercises, selected]);

  const data = useMemo(() => {
    return workouts
      .filter((w) => w.exercise === selected)
      .map((w) => ({
        date: new Date(w.created_at).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" }),
        maxWeight: Math.max(...w.sets.map((s) => s.weight)),
      }))
      .reverse();
  }, [workouts, selected]);

  if (exercises.length === 0) {
    return (
      <div style={styles.tabContent}>
        <div style={styles.card}>
          <div style={{ color: MUTED, fontSize: 13.5 }}>Noch keine Daten. Logge zuerst ein paar Workouts.</div>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.tabContent}>
      <div style={styles.card}>
        <div style={styles.cardTitle}>
          <TrendingUp size={15} /> Gewichtsverlauf
        </div>
        <select style={styles.select} value={selected} onChange={(e) => setSelected(e.target.value)}>
          {exercises.map((ex) => (
            <option key={ex} value={ex}>{ex}</option>
          ))}
        </select>
        <div style={{ height: 220, marginTop: 12 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <CartesianGrid stroke="#2A2D34" strokeDasharray="3 3" />
              <XAxis dataKey="date" stroke={MUTED} fontSize={11} />
              <YAxis stroke={MUTED} fontSize={11} />
              <Tooltip contentStyle={{ background: SURFACE_2, border: "none", borderRadius: 8 }} labelStyle={{ color: TEXT }} />
              <Line type="monotone" dataKey="maxWeight" stroke={ACCENT} strokeWidth={2.5} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: { minHeight: "100vh", background: BG, display: "flex", fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" },
  container: { maxWidth: 480, margin: "0 auto", width: "100%", padding: "20px 16px 40px" },
  logoRow: { display: "flex", alignItems: "center", gap: 8 },
  logoText: { color: TEXT, fontWeight: 800, fontSize: 17, letterSpacing: "0.04em" },
  loginInput: { width: "100%", background: SURFACE, border: `1.5px solid ${SURFACE_2}`, borderRadius: 10, padding: "12px 14px", color: TEXT, fontSize: 15, outline: "none", marginBottom: 12, boxSizing: "border-box" },
  errorText: { color: "#FF6259", fontSize: 12.5, marginBottom: 8 },
  infoText: { color: ACCENT, fontSize: 12.5, marginBottom: 8 },
  linkBtn: { width: "100%", background: "transparent", color: MUTED, border: "none", fontSize: 12.5, marginTop: 12, cursor: "pointer", textDecoration: "underline" },
  topBar: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  logoutBtn: { display: "flex", alignItems: "center", gap: 6, background: SURFACE, color: MUTED, border: "none", borderRadius: 20, padding: "6px 12px", fontSize: 12, cursor: "pointer", maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  tabBar: { display: "flex", gap: 6, background: SURFACE, borderRadius: 10, padding: 4, marginBottom: 18 },
  tabBtn: { flex: 1, border: "none", borderRadius: 8, padding: "8px 4px", fontSize: 12.5, fontWeight: 700, cursor: "pointer" },
  tabContent: { display: "flex", flexDirection: "column", gap: 12 },
  heroCard: { background: `linear-gradient(135deg, ${SURFACE} 0%, ${SURFACE_2} 100%)`, border: `1px solid ${SURFACE_2}`, borderRadius: 16, padding: "22px 18px" },
  heroLabel: { fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", color: MUTED, marginBottom: 6 },
  heroNumber: { fontSize: 40, fontWeight: 800, color: ACCENT, lineHeight: 1 },
  statRow: { display: "flex", gap: 10 },
  statCard: { flex: 1, background: SURFACE, border: `1px solid ${SURFACE_2}`, borderRadius: 14, padding: "14px 14px" },
  card: { background: SURFACE, border: `1px solid ${SURFACE_2}`, borderRadius: 14, padding: 16 },
  cardTitle: { display: "flex", alignItems: "center", gap: 6, fontSize: 13.5, fontWeight: 700, color: TEXT, marginBottom: 10 },
  planList: { listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 6 },
  planListItem: { display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 13.5, color: TEXT, background: SURFACE_2, borderRadius: 8, padding: "8px 10px" },
  input: { width: "100%", background: SURFACE_2, border: "none", borderRadius: 8, padding: "10px 12px", color: TEXT, fontSize: 14, outline: "none", boxSizing: "border-box" },
  select: { width: "100%", background: SURFACE_2, border: "none", borderRadius: 8, padding: "10px 12px", color: TEXT, fontSize: 14, outline: "none" },
  primaryBtn: { width: "100%", background: ACCENT, color: BG, border: "none", borderRadius: 10, padding: "11px 0", fontWeight: 800, fontSize: 14, cursor: "pointer", marginTop: 12, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 },
  secondaryBtn: { width: "100%", background: "transparent", color: ACCENT, border: `1.5px dashed ${SURFACE_2}`, borderRadius: 10, padding: "9px 0", fontWeight: 700, fontSize: 13, cursor: "pointer", marginTop: 10, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 },
  iconBtn: { background: "transparent", border: "none", color: MUTED, cursor: "pointer", padding: 4 },
  iconBtnAccent: { background: ACCENT, border: "none", borderRadius: 8, color: BG, cursor: "pointer", padding: "0 12px" },
  historyRow: { display: "flex", justifyContent: "space-between", alignItems: "center", background: SURFACE_2, borderRadius: 8, padding: "10px 12px" },
  dayRow: { display: "flex", gap: 6, marginBottom: 12, flexWrap: "wrap" },
  dayChip: { border: "none", borderRadius: 8, padding: "6px 10px", fontSize: 12.5, fontWeight: 700, cursor: "pointer" },
};
