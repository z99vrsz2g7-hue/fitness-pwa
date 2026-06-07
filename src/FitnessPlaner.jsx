import { useState, useEffect, useRef } from "react";

const plan = {
  einheiten: [
    {
      id: "A",
      label: "Einheit A",
      name: "Ganzkörper — Schwere Verbundübungen",
      farbe: "#E84B2A",
      uebungen: [
        { name: "LH Kniebeuge (High Bar)",     gerät: "Langhantel + Powerrack",  muskel: "Beine / Gesäß",        sätze: 4, wdhMin: 5,  wdhMax: 7,  pause: 180, hinweis: "Safety Pins einstellen. Knie über Zehen, Brust oben halten." },
        { name: "LH Bankdrücken (flach)",       gerät: "Langhantel + Powerrack",  muskel: "Brust / Trizeps",      sätze: 4, wdhMin: 5,  wdhMax: 7,  pause: 180, hinweis: "Schulterblätter zusammen, Füße fest in den Boden drücken." },
        { name: "LH Rudern vorgebeugt",         gerät: "Langhantel",              muskel: "Rücken / Bizeps",      sätze: 4, wdhMin: 6,  wdhMax: 8,  pause: 150, hinweis: "Oberkörper ~45° vorgebeugt. Stange zur Hüfte ziehen." },
        { name: "LH Schulterdrücken im Rack",   gerät: "Langhantel + Powerrack",  muskel: "Schultern / Trizeps",  sätze: 3, wdhMin: 6,  wdhMax: 8,  pause: 150, hinweis: "Kernspannung halten, LWS nicht überstrecken." },
        { name: "Beinbeuger",                   gerät: "Beinbeuger-Maschine",     muskel: "Hamstrings",           sätze: 3, wdhMin: 10, wdhMax: 12, pause: 90,  hinweis: "Langsam ablassen (3 Sek. exzentrisch)." },
        { name: "LH Bizeps-Curl",               gerät: "Langhantel",              muskel: "Bizeps",               sätze: 3, wdhMin: 8,  wdhMax: 10, pause: 90,  hinweis: "Kein Schwung aus dem Rücken. Unterarme supinieren." },
        { name: "Skull Crusher (LH)",           gerät: "Langhantel + Hantelbank", muskel: "Trizeps",              sätze: 3, wdhMin: 10, wdhMax: 12, pause: 90,  hinweis: "Oberarme senkrecht, nur Unterarme bewegen." },
      ],
    },
    {
      id: "B",
      label: "Einheit B",
      name: "Ganzkörper — Variation & Maschinen",
      farbe: "#2A7BE8",
      uebungen: [
        { name: "Beinpresse",                   gerät: "Beinpresse",              muskel: "Beine / Gesäß",        sätze: 3, wdhMin: 10, wdhMax: 12, pause: 150, hinweis: "Hohes Fußpad = mehr Gesäß. Knie nicht ganz durchdrücken." },
        { name: "KH Schrägbankdrücken",         gerät: "Kurzhanteln + Schrägbank",muskel: "Brust (oben) / Trizeps", sätze: 4, wdhMin: 8,  wdhMax: 10, pause: 150, hinweis: "Bank ca. 30–45°. Ellbogen leicht nach innen." },
        { name: "KH Rudern einarmig",           gerät: "Kurzhanteln + Hantelbank",muskel: "Rücken / Bizeps",      sätze: 4, wdhMin: 10, wdhMax: 12, pause: 120, hinweis: "Bank als Stütze. Ellbogen hoch, Schulterblatt einziehen." },
        { name: "KH Seitheben",                 gerät: "Kurzhanteln",             muskel: "Schultern (seitlich)", sätze: 3, wdhMin: 12, wdhMax: 15, pause: 90,  hinweis: "Leichtes Gewicht, saubere Technik. Daumen leicht nach unten." },
        { name: "LH Rumänisches Kreuzheben",    gerät: "Langhantel",              muskel: "Hamstrings / Gesäß",   sätze: 3, wdhMin: 8,  wdhMax: 10, pause: 150, hinweis: "Stange nah am Körper. Hüfte zurück, Dehnung spüren." },
        { name: "Beinstrecker",                 gerät: "Beinstrecker-Maschine",   muskel: "Quadrizeps",           sätze: 3, wdhMin: 12, wdhMax: 15, pause: 90,  hinweis: "Oben kurz halten. Volle Amplitude." },
        { name: "KH Hammer-Curl",               gerät: "Kurzhanteln",             muskel: "Bizeps / Brachialis",  sätze: 3, wdhMin: 10, wdhMax: 12, pause: 90,  hinweis: "Neutrale Griffhaltung. 2 Sek. hoch / 3 Sek. runter." },
      ],
    },
  ],
};

const MUSKELN = {
  "Beine / Gesäß": "#2ABA6A", "Brust / Trizeps": "#E84B2A", "Brust (oben) / Trizeps": "#E84B2A",
  "Rücken / Bizeps": "#2A7BE8", "Schultern / Trizeps": "#E8A82A", "Schultern (seitlich)": "#E8A82A",
  "Hamstrings": "#2ABA6A", "Hamstrings / Gesäß": "#2ABA6A", "Quadrizeps": "#2ABA6A",
  "Bizeps": "#2A7BE8", "Bizeps / Brachialis": "#2A7BE8", "Trizeps": "#E84B2A",
};

const STORAGE_KEY = "fitnessplaner-v3";

function getClock(secs) {
  const d = new Date(Date.now() + secs * 1000);
  return d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
}
function fmtSecs(s) {
  const m = Math.floor(s / 60), sec = s % 60;
  return m > 0 ? `${m}:${String(sec).padStart(2, "0")}` : `${s}s`;
}

// ── Audio: Beep mit Web Audio API ──
let audioCtx = null;
function playBeep() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    // 3 kurze Beeps für klare Wahrnehmbarkeit
    for (let i = 0; i < 3; i++) {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.type = "sine";
      osc.frequency.value = 880;
      const startTime = audioCtx.currentTime + i * 0.25;
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(0.4, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.2);
      osc.start(startTime);
      osc.stop(startTime + 0.2);
    }
  } catch (_) {}
}

// ── Vibration ──
function vibrate() {
  try { if (navigator.vibrate) navigator.vibrate([400, 150, 400, 150, 400]); } catch (_) {}
}

// ── Notification ──
function showNotification(title, body, farbe) {
  try {
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification(title, { body, badge: "💪", silent: false });
    }
  } catch (_) {}
}
async function bittePermission() {
  try {
    if ("Notification" in window && Notification.permission === "default") {
      return await Notification.requestPermission();
    }
    return Notification.permission;
  } catch (_) { return "denied"; }
}

function initialState() {
  return {
    aktiveEinheit: "A",
    saetze: {},
    gewichte: {},
    offen: { "A-0": true },
    letzteSessions: {},
    letzteEinheitBanner: null,
    timer: null,
    settings: { sound: true, vibration: true, wakeLock: true, notifications: false },
  };
}

function getSatzArray(state, einheitId, uIdx, count) {
  const k = `${einheitId}-${uIdx}`;
  const arr = state.saetze[k];
  if (arr && arr.length === count) return arr;
  return Array.from({ length: count }, () => ({ done: false, wdh: "" }));
}

export default function FitnessPlaner() {
  const [data, setData] = useState(initialState);
  const [loaded, setLoaded] = useState(false);
  const [tick, setTick] = useState(0);
  const [showInfo, setShowInfo] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [notifPermission, setNotifPermission] = useState(
    typeof Notification !== "undefined" ? Notification.permission : "denied"
  );
  const intervalRef = useRef(null);
  const wakeLockRef = useRef(null);
  const lastTimerDoneRef = useRef(false);

  // Load
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.timer && parsed.timer.endetUm < Date.now() - 5 * 60 * 1000) {
          parsed.timer = null;
        }
        setData({ ...initialState(), ...parsed, settings: { ...initialState().settings, ...(parsed.settings || {}) } });
      }
    } catch (_) {}
    setLoaded(true);
  }, []);

  // Save
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_) {}
  }, [data, loaded]);

  // Timer tick
  useEffect(() => {
    if (!data.timer) { clearInterval(intervalRef.current); return; }
    intervalRef.current = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(intervalRef.current);
  }, [data.timer]);

  const einheit = plan.einheiten.find((e) => e.id === data.aktiveEinheit);
  const naechste = data.aktiveEinheit === "A" ? "B" : "A";
  const verbleibend = data.timer ? Math.max(0, Math.round((data.timer.endetUm - Date.now()) / 1000)) : 0;
  const timerDone = data.timer && verbleibend === 0;

  // ── Wake Lock: Bildschirm wach halten ──
  useEffect(() => {
    async function acquire() {
      if (data.timer && !timerDone && data.settings.wakeLock && "wakeLock" in navigator) {
        try { wakeLockRef.current = await navigator.wakeLock.request("screen"); } catch (_) {}
      }
    }
    async function release() {
      if (wakeLockRef.current) {
        try { await wakeLockRef.current.release(); } catch (_) {}
        wakeLockRef.current = null;
      }
    }
    if (data.timer && !timerDone) acquire(); else release();
    return () => { release(); };
  }, [data.timer, timerDone, data.settings.wakeLock]);

  // ── Trigger alerts when timer hits 0 ──
  useEffect(() => {
    if (timerDone && !lastTimerDoneRef.current) {
      lastTimerDoneRef.current = true;
      if (data.settings.sound) playBeep();
      if (data.settings.vibration) vibrate();
      if (data.settings.notifications && notifPermission === "granted") {
        showNotification("⏱ Pause vorbei!", "Nächster Satz kann starten 💪");
      }
    }
    if (!timerDone) lastTimerDoneRef.current = false;
  }, [timerDone, data.settings, notifPermission]);

  const pausePct = data.timer ? Math.max(0, (verbleibend / data.timer.gesamt) * 100) : 0;

  function update(partial) { setData((d) => ({ ...d, ...partial })); }
  function startPause(key, secs) {
    update({ timer: { key, endetUm: Date.now() + secs * 1000, gesamt: secs } });
    // Audio Context auf User-Geste hin aktivieren (sonst startet er nicht)
    if (data.settings.sound) {
      try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === "suspended") audioCtx.resume();
      } catch (_) {}
    }
  }
  function stopTimer() { update({ timer: null }); }

  function toggleSatz(uIdx, sIdx) {
    const ü = einheit.uebungen[uIdx];
    const key = `${data.aktiveEinheit}-${uIdx}`;
    const arr = getSatzArray(data, data.aktiveEinheit, uIdx, ü.sätze);
    const next = arr.map((s, i) => (i === sIdx ? { ...s, done: !s.done } : s));
    const wasChecking = !arr[sIdx].done;
    const alleDone = next.every((s) => s.done);
    update({ saetze: { ...data.saetze, [key]: next } });
    if (wasChecking && !alleDone) startPause(key, ü.pause);
    else if (wasChecking && alleDone) {
      stopTimer();
      const nextIdx = uIdx + 1;
      if (nextIdx < einheit.uebungen.length) {
        update({ offen: { ...data.offen, [`${data.aktiveEinheit}-${nextIdx}`]: true } });
      }
    } else if (data.timer?.key === key) stopTimer();
  }

  function setWdhProSatz(uIdx, sIdx, val) {
    const ü = einheit.uebungen[uIdx];
    const key = `${data.aktiveEinheit}-${uIdx}`;
    const arr = getSatzArray(data, data.aktiveEinheit, uIdx, ü.sätze);
    const next = arr.map((s, i) => (i === sIdx ? { ...s, wdh: val } : s));
    update({ saetze: { ...data.saetze, [key]: next } });
  }
  function setGewicht(uIdx, val) {
    update({ gewichte: { ...data.gewichte, [`${data.aktiveEinheit}-${uIdx}`]: val } });
  }
  function toggleOffen(key) { update({ offen: { ...data.offen, [key]: !data.offen[key] } }); }

  function abschliessen() {
    const eId = data.aktiveEinheit;
    const sessionData = {};
    einheit.uebungen.forEach((ü, i) => {
      const k = `${eId}-${i}`;
      const arr = getSatzArray(data, eId, i, ü.sätze);
      sessionData[i] = { gewicht: data.gewichte[k] || "", wdh: arr.map((s) => s.wdh || "") };
    });
    update({
      letzteSessions: { ...data.letzteSessions, [eId]: sessionData },
      letzteEinheitBanner: eId,
      saetze: {},
      offen: { [`${naechste}-0`]: true },
      timer: null,
      aktiveEinheit: naechste,
    });
  }

  function toggleSetting(key, val) {
    update({ settings: { ...data.settings, [key]: val } });
  }

  async function aktivierenNotifications() {
    const perm = await bittePermission();
    setNotifPermission(perm);
    if (perm === "granted") {
      toggleSetting("notifications", true);
    }
  }

  function testAlert() {
    if (data.settings.sound) playBeep();
    if (data.settings.vibration) vibrate();
    if (data.settings.notifications && notifPermission === "granted") {
      showNotification("⏱ Test", "So klingt's wenn die Pause vorbei ist 💪");
    }
  }

  const gesamtSaetze = einheit.uebungen.reduce((s, ü) => s + ü.sätze, 0);
  const erledigeSaetze = einheit.uebungen.reduce((s, ü, i) => {
    return s + getSatzArray(data, data.aktiveEinheit, i, ü.sätze).filter((x) => x.done).length;
  }, 0);
  const prozent = gesamtSaetze ? Math.round((erledigeSaetze / gesamtSaetze) * 100) : 0;
  const allesDone = erledigeSaetze === gesamtSaetze;

  if (!loaded) {
    return <div style={{ minHeight: "100vh", background: "#0D0F12", color: "#444", padding: "32px", fontFamily: "Georgia, serif", fontSize: "13px" }}>Lade…</div>;
  }

  return (
    <div style={{
      minHeight: "100vh", background: "#0D0F12", color: "#F0EDE8",
      fontFamily: "'Georgia', serif", maxWidth: "680px", margin: "0 auto", paddingBottom: "48px",
    }}>

      {/* Header */}
      <div style={{ padding: "26px 28px 18px", borderBottom: "1px solid #1E2128" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px" }}>
          <div>
            <div style={{ fontSize: "10px", letterSpacing: "3px", color: "#555", textTransform: "uppercase", marginBottom: "6px" }}>
              Home Gym · Ganzkörper A/B
            </div>
            <div style={{ fontSize: "24px", fontWeight: "bold", letterSpacing: "-0.5px", lineHeight: 1.2 }}>
              Kraft &amp;<br />Muskelaufbau
            </div>
            <div style={{ display: "flex", gap: "5px", flexWrap: "wrap", marginTop: "10px" }}>
              {[
                ["🔊", data.settings.sound],
                ["📳", data.settings.vibration],
                ["🌞", data.settings.wakeLock],
              ].map(([icon, on], i) => (
                <span key={i} style={{
                  background: on ? "#161820" : "#0F1114",
                  border: `1px solid ${on ? "#2A2D35" : "#161820"}`,
                  borderRadius: "20px", padding: "2px 8px", fontSize: "11px",
                  opacity: on ? 1 : 0.3,
                }}>{icon}</span>
              ))}
              <button onClick={() => setShowSettings(true)} style={{
                background: "#161820", border: "1px solid #2A2D35",
                borderRadius: "20px", padding: "2px 10px", fontSize: "10px",
                color: "#888", cursor: "pointer", fontFamily: "inherit",
              }}>⚙ Einstellen</button>
            </div>
          </div>
          <div style={{ flexShrink: 0, position: "relative", width: "64px", height: "64px" }}>
            <svg width="64" height="64" style={{ transform: "rotate(-90deg)" }}>
              <circle cx="32" cy="32" r="26" fill="none" stroke="#1A1D22" strokeWidth="5" />
              <circle cx="32" cy="32" r="26" fill="none" stroke={einheit.farbe}
                strokeWidth="5" strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 26}`}
                strokeDashoffset={`${2 * Math.PI * 26 * (1 - prozent / 100)}`}
                style={{ transition: "stroke-dashoffset 0.4s ease" }}
              />
            </svg>
            <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
              <div style={{ fontSize: "13px", fontWeight: "bold", color: einheit.farbe }}>{prozent}%</div>
              <div style={{ fontSize: "9px", color: "#444", marginTop: "1px" }}>{erledigeSaetze}/{gesamtSaetze}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Settings Panel (modal-like) */}
      {showSettings && (
        <div style={{
          margin: "14px 28px 0", background: "#13161B",
          border: "1px solid #2A2D35", borderRadius: "10px", padding: "16px",
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
            <div style={{ fontSize: "13px", fontWeight: "bold", color: "#D0CCC8" }}>Pause-Benachrichtigungen</div>
            <button onClick={() => setShowSettings(false)} style={{
              background: "transparent", border: "none", color: "#555", fontSize: "18px",
              cursor: "pointer", padding: 0, fontFamily: "inherit",
            }}>✕</button>
          </div>

          {[
            { key: "sound", icon: "🔊", label: "Beep-Sound", desc: "3 kurze Töne wenn die Pause vorbei ist" },
            { key: "vibration", icon: "📳", label: "Vibration", desc: "Handy vibriert (nur auf Mobilgeräten)" },
            { key: "wakeLock", icon: "🌞", label: "Bildschirm wach halten", desc: "Display bleibt während der Pause an" },
          ].map((s) => (
            <div key={s.key} style={{
              display: "flex", alignItems: "center", gap: "12px",
              padding: "10px 0", borderBottom: "1px solid #1A1D22",
            }}>
              <span style={{ fontSize: "18px" }}>{s.icon}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: "13px", color: "#D0CCC8" }}>{s.label}</div>
                <div style={{ fontSize: "10px", color: "#555", marginTop: "1px" }}>{s.desc}</div>
              </div>
              <button onClick={() => toggleSetting(s.key, !data.settings[s.key])} style={{
                width: "44px", height: "24px", borderRadius: "12px",
                background: data.settings[s.key] ? einheit.farbe : "#1A1D22",
                border: `1px solid ${data.settings[s.key] ? einheit.farbe : "#252830"}`,
                position: "relative", cursor: "pointer", transition: "all 0.2s",
              }}>
                <div style={{
                  position: "absolute", top: "2px",
                  left: data.settings[s.key] ? "22px" : "2px",
                  width: "18px", height: "18px",
                  borderRadius: "50%", background: "#fff",
                  transition: "left 0.2s",
                }} />
              </button>
            </div>
          ))}

          {/* Notifications - special handling */}
          <div style={{ display: "flex", alignItems: "center", gap: "12px", padding: "10px 0", borderBottom: "1px solid #1A1D22" }}>
            <span style={{ fontSize: "18px" }}>🔔</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: "13px", color: "#D0CCC8" }}>Browser-Notifications</div>
              <div style={{ fontSize: "10px", color: "#555", marginTop: "1px" }}>
                {notifPermission === "granted" ? "✓ Aktiviert"
                  : notifPermission === "denied" ? "✕ Vom Browser blockiert — im Browser-Menü erlauben"
                  : "Funktioniert nur in offenen Browser-Tabs"}
              </div>
            </div>
            {notifPermission === "default" ? (
              <button onClick={aktivierenNotifications} style={{
                background: einheit.farbe, border: "none", color: "#fff",
                borderRadius: "6px", padding: "5px 10px", fontSize: "11px",
                cursor: "pointer", fontFamily: "inherit",
              }}>Erlauben</button>
            ) : notifPermission === "granted" ? (
              <button onClick={() => toggleSetting("notifications", !data.settings.notifications)} style={{
                width: "44px", height: "24px", borderRadius: "12px",
                background: data.settings.notifications ? einheit.farbe : "#1A1D22",
                border: `1px solid ${data.settings.notifications ? einheit.farbe : "#252830"}`,
                position: "relative", cursor: "pointer",
              }}>
                <div style={{
                  position: "absolute", top: "2px",
                  left: data.settings.notifications ? "22px" : "2px",
                  width: "18px", height: "18px", borderRadius: "50%", background: "#fff",
                  transition: "left 0.2s",
                }} />
              </button>
            ) : (
              <div style={{ fontSize: "10px", color: "#444" }}>—</div>
            )}
          </div>

          <button onClick={testAlert} style={{
            marginTop: "14px", width: "100%",
            background: "transparent", border: "1px solid #2A2D35", color: "#D0CCC8",
            borderRadius: "6px", padding: "10px", fontSize: "12px",
            cursor: "pointer", fontFamily: "inherit",
          }}>🔊 Test-Alarm abspielen</button>

          <div style={{ marginTop: "12px", fontSize: "10px", color: "#3A3E48", lineHeight: 1.6 }}>
            💡 <strong style={{ color: "#555" }}>Tipp:</strong> Im Gym Handy mit Display nach oben hinlegen. Mit aktiviertem Wake Lock bleibt der Timer permanent sichtbar und du hörst/spürst, wenn die Pause vorbei ist. Echte Push-Notifications wenn die App komplett geschlossen ist gehen leider nicht.
          </div>
        </div>
      )}

      {/* Pause Timer Banner */}
      {data.timer && (
        <div style={{
          margin: "14px 28px 0",
          background: timerDone ? "#0D1A0F" : "#13161B",
          border: `2px solid ${timerDone ? "#2ABA6A" : "#2A2D3555"}`,
          borderRadius: "10px", padding: "12px 16px",
          animation: timerDone ? "pulse 0.6s ease-in-out infinite alternate" : "none",
        }}>
          <style>{`@keyframes pulse { from { box-shadow: 0 0 0 0 #2ABA6A44; } to { box-shadow: 0 0 0 8px #2ABA6A00; } }`}</style>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
            <div>
              {timerDone ? (
                <>
                  <div style={{ fontSize: "16px", fontWeight: "bold", color: "#2ABA6A" }}>✓ Pause vorbei!</div>
                  <div style={{ fontSize: "11px", color: "#5A6270", marginTop: "2px" }}>Nächster Satz starten 💪</div>
                </>
              ) : (
                <>
                  <div style={{ fontSize: "13px", fontWeight: "bold", color: "#D0CCC8" }}>
                    Nächster Satz um <span style={{ color: einheit.farbe }}>{getClock(verbleibend)} Uhr</span>
                  </div>
                  <div style={{ fontSize: "11px", color: "#444", marginTop: "2px" }}>Noch {fmtSecs(verbleibend)} Min.</div>
                </>
              )}
            </div>
            <button onClick={stopTimer} style={{
              background: "transparent", border: "1px solid #2A2D35", color: "#555",
              borderRadius: "6px", padding: "4px 10px", fontSize: "11px", cursor: "pointer", fontFamily: "inherit",
            }}>✕</button>
          </div>
          <div style={{ background: "#1A1D22", borderRadius: "3px", height: "3px", overflow: "hidden" }}>
            <div style={{
              width: `${100 - pausePct}%`, height: "100%",
              background: timerDone ? "#2ABA6A" : einheit.farbe,
              transition: "width 1s linear", borderRadius: "3px",
            }} />
          </div>
        </div>
      )}

      {/* Nächste Einheit Banner */}
      {data.letzteEinheitBanner && !data.timer && (
        <div style={{
          margin: "14px 28px 0", background: "#13161B",
          border: `1px solid ${plan.einheiten.find(e => e.id === naechste).farbe}33`,
          borderRadius: "8px", padding: "11px 14px",
          display: "flex", justifyContent: "space-between", alignItems: "center",
        }}>
          <div>
            <div style={{ fontSize: "10px", color: "#444", marginBottom: "2px" }}>✓ Letzte Session: Einheit {data.letzteEinheitBanner}</div>
            <div style={{ fontSize: "13px", color: "#D0CCC8" }}>
              Heute: Einheit <strong style={{ color: einheit.farbe }}>{data.aktiveEinheit}</strong>
            </div>
          </div>
          <button onClick={() => update({ letzteEinheitBanner: null })} style={{
            background: "transparent", border: "1px solid #2A2D35", color: "#555",
            borderRadius: "6px", padding: "4px 10px", fontSize: "11px", cursor: "pointer", fontFamily: "inherit",
          }}>✕</button>
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: "flex", borderBottom: "1px solid #1A1D22", padding: "0 20px", marginTop: "16px" }}>
        {plan.einheiten.map((e) => (
          <button key={e.id} onClick={() => update({ aktiveEinheit: e.id, timer: null })} style={{
            flex: 1, background: "transparent", border: "none",
            borderBottom: data.aktiveEinheit === e.id ? `2px solid ${e.farbe}` : "2px solid transparent",
            color: data.aktiveEinheit === e.id ? "#F0EDE8" : "#3A3E48",
            padding: "11px 6px 9px", fontSize: "12px", cursor: "pointer",
            fontFamily: "inherit", marginBottom: "-1px", textAlign: "center",
          }}>
            <span style={{
              display: "inline-flex", alignItems: "center", justifyContent: "center",
              width: "20px", height: "20px", borderRadius: "50%",
              background: data.aktiveEinheit === e.id ? e.farbe : "#1E2128",
              color: "#fff", fontSize: "11px", fontWeight: "bold", marginRight: "6px",
            }}>{e.id}</span>
            {e.label}
          </button>
        ))}
      </div>

      {/* Einheit Header */}
      <div style={{ padding: "18px 28px 10px" }}>
        <div style={{ fontSize: "10px", letterSpacing: "2px", color: einheit.farbe, textTransform: "uppercase", marginBottom: "4px" }}>
          Ganzkörper · Einheit {einheit.id}
        </div>
        <div style={{ fontSize: "17px", fontWeight: "bold", marginBottom: "10px" }}>{einheit.name}</div>
      </div>

      {/* Übungen */}
      <div style={{ padding: "0 28px", display: "flex", flexDirection: "column", gap: "8px" }}>
        {einheit.uebungen.map((ü, uIdx) => {
          const key = `${data.aktiveEinheit}-${uIdx}`;
          const satzArr = getSatzArray(data, data.aktiveEinheit, uIdx, ü.sätze);
          const erledigtSaetze = satzArr.filter((s) => s.done).length;
          const alleErledigt = erledigtSaetze === ü.sätze;
          const istOffen = !!data.offen[key];
          const muskelFarbe = MUSKELN[ü.muskel] || "#555";
          const gewicht = data.gewichte[key] || "";
          const istAktivTimer = data.timer?.key === key;

          const letzte = data.letzteSessions[data.aktiveEinheit]?.[uIdx];
          const letztesGewicht = letzte?.gewicht || "";
          const letzteWdh = letzte?.wdh?.filter((w) => w) || [];
          const letzteWdhStr = letzteWdh.length > 0 ? letzteWdh.join(" · ") : "";

          let progressionHint = null;
          if (letzte && letzteWdh.length === ü.sätze) {
            const alleAmMax = letzteWdh.every((w) => parseInt(w) >= ü.wdhMax);
            if (alleAmMax) progressionHint = `🚀 Letztes Mal alle Sätze auf ${ü.wdhMax} — heute +2,5 kg!`;
          }

          return (
            <div key={key} style={{
              background: alleErledigt ? "#0F1114" : istAktivTimer ? "#14181F" : "#13161B",
              border: `1px solid ${istAktivTimer ? einheit.farbe + "55" : alleErledigt ? "#181A1F" : "#1D2028"}`,
              borderLeft: `3px solid ${alleErledigt ? "#252A30" : einheit.farbe}`,
              borderRadius: "10px", overflow: "hidden", transition: "all 0.2s",
            }}>
              <div onClick={() => toggleOffen(key)} style={{
                padding: "12px 14px", cursor: "pointer",
                display: "flex", gap: "12px", alignItems: "center",
                opacity: alleErledigt ? 0.55 : 1,
              }}>
                <div style={{
                  flexShrink: 0, width: "36px", height: "36px", borderRadius: "50%",
                  background: alleErledigt ? einheit.farbe : "#1A1D22",
                  border: `2px solid ${alleErledigt ? einheit.farbe : "#2A2D35"}`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: alleErledigt ? "14px" : "11px", fontWeight: "bold",
                  color: alleErledigt ? "#fff" : erledigtSaetze > 0 ? einheit.farbe : "#3A3E48",
                }}>{alleErledigt ? "✓" : `${erledigtSaetze}/${ü.sätze}`}</div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontWeight: "bold", fontSize: "14px",
                    color: alleErledigt ? "#3A3E45" : "#F0EDE8",
                    textDecoration: alleErledigt ? "line-through" : "none", marginBottom: "3px",
                  }}>{ü.name}</div>
                  <div style={{ display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap" }}>
                    <span style={{ fontSize: "10px", color: "#2E3540" }}>▸ {ü.gerät}</span>
                    <span style={{
                      background: muskelFarbe + "22", border: `1px solid ${muskelFarbe}44`,
                      borderRadius: "10px", padding: "1px 7px", fontSize: "10px", color: muskelFarbe,
                    }}>{ü.muskel}</span>
                  </div>
                  {!istOffen && letzte && (letztesGewicht || letzteWdhStr) && (
                    <div style={{ marginTop: "5px", fontSize: "10px", color: "#4A5260", fontStyle: "italic" }}>
                      Letztes Mal: {letztesGewicht && `${letztesGewicht} kg`}{letztesGewicht && letzteWdhStr && " × "}{letzteWdhStr}
                    </div>
                  )}
                </div>

                <div style={{ flexShrink: 0, textAlign: "right" }}>
                  <div style={{ fontSize: "13px", fontWeight: "bold", color: alleErledigt ? "#2A2D35" : einheit.farbe }}>
                    {ü.sätze} × {ü.wdhMin}–{ü.wdhMax}
                  </div>
                  <div style={{ fontSize: "10px", color: "#333", marginTop: "2px" }}>{istOffen ? "▲" : "▼"}</div>
                </div>
              </div>

              {istOffen && (
                <div style={{ borderTop: "1px solid #161820" }}>
                  <div style={{ padding: "10px 14px 6px", fontSize: "12px", color: "#484E5C", lineHeight: 1.45 }}>{ü.hinweis}</div>

                  {letzte && (letztesGewicht || letzteWdhStr) && (
                    <div style={{
                      margin: "4px 14px 0", padding: "8px 12px",
                      background: "#0D1015", border: "1px solid #1A1D22",
                      borderLeft: `2px solid ${muskelFarbe}66`, borderRadius: "6px",
                      fontSize: "11px", color: "#5A6270",
                    }}>
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <span style={{ color: "#3A3E48", letterSpacing: "0.5px", textTransform: "uppercase", fontSize: "9px" }}>Letztes Mal</span>
                        {letztesGewicht && <span style={{ color: "#D0CCC8", fontWeight: "bold" }}>{letztesGewicht} kg</span>}
                      </div>
                      {letzteWdhStr && <div style={{ marginTop: "3px", color: "#6A7280" }}>Wdh.: {letzteWdhStr}</div>}
                      {progressionHint && <div style={{ marginTop: "5px", color: "#2ABA6A", fontWeight: "bold" }}>{progressionHint}</div>}
                    </div>
                  )}

                  <div style={{
                    padding: "10px 14px", display: "flex", alignItems: "center", gap: "10px",
                    borderBottom: "1px solid #161820", marginTop: "8px",
                  }}>
                    <span style={{ fontSize: "11px", color: "#3A3E48" }}>⚖ Gewicht</span>
                    <input
                      type="number" inputMode="decimal"
                      value={gewicht}
                      onChange={(e) => setGewicht(uIdx, e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                      placeholder={letztesGewicht || "—"}
                      style={{
                        background: "#1A1D22", border: "1px solid #252830",
                        borderRadius: "6px", color: "#F0EDE8",
                        fontSize: "14px", fontWeight: "bold",
                        padding: "6px 10px", width: "82px",
                        fontFamily: "inherit", outline: "none", textAlign: "center",
                      }}
                    />
                    <span style={{ fontSize: "11px", color: "#3A3E48" }}>kg</span>
                    {letztesGewicht && gewicht && parseFloat(gewicht) > parseFloat(letztesGewicht) && (
                      <span style={{ fontSize: "10px", color: "#2ABA6A" }}>↑ +{(parseFloat(gewicht) - parseFloat(letztesGewicht)).toFixed(1)} kg</span>
                    )}
                  </div>

                  <div style={{ padding: "8px 14px 12px", display: "flex", flexDirection: "column", gap: "5px" }}>
                    {satzArr.map((satz, sIdx) => {
                      const isNext = !satz.done && satzArr.slice(0, sIdx).every((s) => s.done);
                      const letzteSatzWdh = letzte?.wdh?.[sIdx] || "";
                      const erreichtMax = satz.wdh && parseInt(satz.wdh) >= ü.wdhMax;
                      return (
                        <div key={sIdx} style={{
                          display: "flex", alignItems: "center", gap: "10px", padding: "8px 10px",
                          background: satz.done ? "#0D0F12" : isNext ? "#161B22" : "#0F1215",
                          border: `1px solid ${satz.done ? "#1A1D22" : isNext ? einheit.farbe + "44" : "#161820"}`,
                          borderRadius: "7px", transition: "all 0.15s",
                          opacity: !satz.done && !isNext && satzArr.slice(0, sIdx).some((s) => !s.done) ? 0.5 : 1,
                        }}>
                          <div
                            onClick={() => toggleSatz(uIdx, sIdx)}
                            style={{
                              width: "22px", height: "22px", borderRadius: "6px", flexShrink: 0,
                              border: `1.5px solid ${satz.done ? einheit.farbe : isNext ? einheit.farbe + "88" : "#2A2D35"}`,
                              background: satz.done ? einheit.farbe : "transparent",
                              display: "flex", alignItems: "center", justifyContent: "center",
                              fontSize: "12px", color: "#fff", cursor: "pointer",
                            }}>{satz.done ? "✓" : ""}</div>

                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{
                              fontSize: "13px", fontWeight: isNext ? "bold" : "normal",
                              color: satz.done ? "#5A6270" : isNext ? "#F0EDE8" : "#555",
                            }}>
                              Satz {sIdx + 1}
                              {isNext && !satz.done && (
                                <span style={{ marginLeft: "6px", fontSize: "9px", color: einheit.farbe, letterSpacing: "0.5px" }}>AKTUELL</span>
                              )}
                            </div>
                            {letzteSatzWdh && !satz.done && (
                              <div style={{ fontSize: "9px", color: "#3A3E48", marginTop: "1px" }}>Letztes Mal: {letzteSatzWdh} Wdh.</div>
                            )}
                          </div>

                          <input
                            type="number" inputMode="numeric"
                            value={satz.wdh}
                            onChange={(e) => setWdhProSatz(uIdx, sIdx, e.target.value)}
                            placeholder={`${ü.wdhMin}–${ü.wdhMax}`}
                            style={{
                              background: satz.done ? "#1A1D22" : "#161820",
                              border: `1px solid ${erreichtMax ? "#2ABA6A66" : "#252830"}`,
                              borderRadius: "5px",
                              color: erreichtMax ? "#2ABA6A" : "#F0EDE8",
                              fontSize: "13px", fontWeight: "bold",
                              padding: "5px 6px", width: "60px",
                              fontFamily: "inherit", outline: "none", textAlign: "center",
                              flexShrink: 0,
                            }}
                          />
                          <span style={{ fontSize: "10px", color: "#3A3E48", flexShrink: 0 }}>Wdh.</span>

                          {satz.done && sIdx === erledigtSaetze - 1 && istAktivTimer && !alleErledigt && (
                            <div style={{ fontSize: "10px", color: einheit.farbe, fontWeight: "bold", flexShrink: 0 }}>
                              ⏱ {getClock(verbleibend)}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {erledigtSaetze > 0 && !alleErledigt && (
                      <button
                        onClick={() => istAktivTimer ? stopTimer() : startPause(key, ü.pause)}
                        style={{
                          marginTop: "4px",
                          background: istAktivTimer ? einheit.farbe + "22" : "transparent",
                          border: `1px solid ${istAktivTimer ? einheit.farbe : "#252830"}`,
                          color: istAktivTimer ? einheit.farbe : "#444",
                          borderRadius: "6px", padding: "6px 12px",
                          fontSize: "11px", cursor: "pointer", fontFamily: "inherit",
                          alignSelf: "flex-start",
                        }}
                      >⏱ {istAktivTimer ? `Pause bis ${getClock(verbleibend)} Uhr` : `Pause starten (${fmtSecs(ü.pause)} Min.)`}</button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div style={{ padding: "16px 28px 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <button onClick={() => setShowInfo(!showInfo)} style={{
          background: "transparent", border: "none", color: "#3A3E48",
          fontSize: "11px", cursor: "pointer", fontFamily: "inherit",
        }}>{showInfo ? "Hinweise ▲" : "Hinweise ▼"}</button>

        <div style={{ display: "flex", gap: "8px" }}>
          <button onClick={() => update({ saetze: {}, timer: null, offen: { [`${data.aktiveEinheit}-0`]: true } })} style={{
            background: "transparent", border: "1px solid #1E2128", color: "#3A3E48",
            borderRadius: "6px", padding: "6px 12px", fontSize: "11px",
            cursor: "pointer", fontFamily: "inherit",
          }}>↺ Reset</button>

          {allesDone && (
            <button onClick={abschliessen} style={{
              background: einheit.farbe, border: "none", color: "#fff",
              borderRadius: "6px", padding: "8px 18px",
              fontSize: "13px", fontWeight: "bold",
              cursor: "pointer", fontFamily: "inherit",
            }}>✓ Einheit abschließen</button>
          )}
        </div>
      </div>

      {showInfo && (
        <div style={{
          margin: "12px 28px 0", background: "#13161B", border: "1px solid #1E2228",
          borderRadius: "8px", padding: "14px 16px",
          fontSize: "11px", color: "#5A6270", lineHeight: 1.7,
        }}>
          <div style={{ color: "#D0CCC8", fontWeight: "bold", marginBottom: "8px", fontSize: "12px" }}>📈 Doppelte Progression</div>
          Bleib beim Gewicht, bis du <strong>alle Sätze am oberen Wdh.-Ende</strong> schaffst.<br />
          12,12,11,10 → 13,13,12,12 → 14,14,13,13 → 15,15,14,14 → <strong style={{ color: "#2ABA6A" }}>15,15,15,15 → +2,5 kg</strong>
        </div>
      )}
    </div>
  );
}
