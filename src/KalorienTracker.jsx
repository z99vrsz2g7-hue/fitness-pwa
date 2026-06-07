import { useState, useEffect } from "react";

const STORAGE_KEY = "kalorientracker-v1";

const STANDARD_ZIELE = {
  kcalTraining: 2900,
  kcalRuhe: 2550,
  protein: 167,
  startGewicht: 76,
  zielGewicht: 80,
};

function heuteIso() {
  const d = new Date();
  return d.toISOString().split("T")[0];
}
function isoToLabel(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" });
}
function isoToShort(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" });
}
function addDays(iso, n) {
  const d = new Date(iso);
  d.setDate(d.getDate() + n);
  return d.toISOString().split("T")[0];
}

function initialState() {
  return {
    tage: {},  // { "2026-05-27": { tagTyp, mahlzeiten:[], gewicht } }
    ziele: { ...STANDARD_ZIELE },
  };
}

function getTag(state, iso) {
  return state.tage[iso] || { tagTyp: "training", mahlzeiten: [], gewicht: "" };
}

export default function KalorienTracker() {
  const [data, setData] = useState(initialState);
  const [loaded, setLoaded] = useState(false);
  const [aktivesDatum, setAktivesDatum] = useState(heuteIso());
  const [mahlzeitName, setMahlzeitName] = useState("");
  const [mahlzeitKcal, setMahlzeitKcal] = useState("");
  const [mahlzeitProtein, setMahlzeitProtein] = useState("");
  const [zeigeVerlauf, setZeigeVerlauf] = useState(false);
  const [zeigeZiele, setZeigeZiele] = useState(false);

  // Load
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        setData({ ...initialState(), ...parsed, ziele: { ...STANDARD_ZIELE, ...(parsed.ziele || {}) } });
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

  const tag = getTag(data, aktivesDatum);
  const istHeute = aktivesDatum === heuteIso();
  const kcalZiel = tag.tagTyp === "training" ? data.ziele.kcalTraining : data.ziele.kcalRuhe;
  const proteinZiel = data.ziele.protein;

  const kcalSumme = tag.mahlzeiten.reduce((s, m) => s + (parseInt(m.kcal) || 0), 0);
  const proteinSumme = tag.mahlzeiten.reduce((s, m) => s + (parseInt(m.protein) || 0), 0);

  const kcalProzent = Math.min(100, (kcalSumme / kcalZiel) * 100);
  const proteinProzent = Math.min(100, (proteinSumme / proteinZiel) * 100);
  const kcalDelta = kcalSumme - kcalZiel;

  function updateTag(iso, patch) {
    setData((d) => ({
      ...d,
      tage: { ...d.tage, [iso]: { ...getTag(d, iso), ...patch } },
    }));
  }

  function addMahlzeit() {
    if (!mahlzeitKcal && !mahlzeitProtein) return;
    const neue = {
      name: mahlzeitName || "Mahlzeit",
      kcal: mahlzeitKcal || "0",
      protein: mahlzeitProtein || "0",
      zeit: new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }),
    };
    updateTag(aktivesDatum, { mahlzeiten: [...tag.mahlzeiten, neue] });
    setMahlzeitName(""); setMahlzeitKcal(""); setMahlzeitProtein("");
  }

  function removeMahlzeit(idx) {
    updateTag(aktivesDatum, { mahlzeiten: tag.mahlzeiten.filter((_, i) => i !== idx) });
  }

  // History data — last 14 days
  const verlaufTage = Array.from({ length: 14 }, (_, i) => addDays(heuteIso(), -13 + i));
  const verlaufStats = verlaufTage.map((iso) => {
    const t = getTag(data, iso);
    const kcal = t.mahlzeiten.reduce((s, m) => s + (parseInt(m.kcal) || 0), 0);
    const prot = t.mahlzeiten.reduce((s, m) => s + (parseInt(m.protein) || 0), 0);
    const ziel = t.tagTyp === "training" ? data.ziele.kcalTraining : data.ziele.kcalRuhe;
    return { iso, kcal, prot, gewicht: t.gewicht, ziel, tagTyp: t.tagTyp };
  });

  // Weight trend
  const gewichtsDaten = verlaufStats.filter((s) => s.gewicht).map((s) => ({ iso: s.iso, kg: parseFloat(s.gewicht) }));
  const aktuellesGewicht = gewichtsDaten.length > 0 ? gewichtsDaten[gewichtsDaten.length - 1].kg : null;
  const ersteGewicht = gewichtsDaten.length > 0 ? gewichtsDaten[0].kg : null;
  const gewichtsDelta = (aktuellesGewicht !== null && ersteGewicht !== null) ? aktuellesGewicht - ersteGewicht : null;

  const fortschrittProzent = aktuellesGewicht
    ? ((aktuellesGewicht - data.ziele.startGewicht) / (data.ziele.zielGewicht - data.ziele.startGewicht)) * 100
    : 0;

  // 7-day kcal average
  const letzte7 = verlaufStats.slice(-7).filter((s) => s.kcal > 0);
  const schnitt7 = letzte7.length > 0 ? Math.round(letzte7.reduce((s, x) => s + x.kcal, 0) / letzte7.length) : 0;
  const schnitt7Ziel = letzte7.length > 0 ? Math.round(letzte7.reduce((s, x) => s + x.ziel, 0) / letzte7.length) : 0;
  const schnitt7Delta = schnitt7 - schnitt7Ziel;

  if (!loaded) {
    return <div style={{ minHeight: "100vh", background: "#0D0F12", color: "#444", padding: "32px", fontFamily: "Georgia, serif", fontSize: "13px" }}>Lade…</div>;
  }

  const FARBEN = { protein: "#E84B2A", kcal: "#E8A82A", gewicht: "#2ABA6A", training: "#E84B2A", ruhe: "#2A7BE8" };
  const tagFarbe = tag.tagTyp === "training" ? FARBEN.training : FARBEN.ruhe;

  return (
    <div style={{
      minHeight: "100vh", background: "#0D0F12", color: "#F0EDE8",
      fontFamily: "'Georgia', serif", maxWidth: "680px", margin: "0 auto", paddingBottom: "48px",
    }}>

      {/* Header */}
      <div style={{ padding: "26px 28px 18px", borderBottom: "1px solid #1E2128" }}>
        <div style={{ fontSize: "10px", letterSpacing: "3px", color: "#555", textTransform: "uppercase", marginBottom: "6px" }}>
          Lean Bulk · 76 → 80 kg
        </div>
        <div style={{ fontSize: "24px", fontWeight: "bold", letterSpacing: "-0.5px", lineHeight: 1.2 }}>
          Kalorien &amp;<br />Gewicht
        </div>


        {/* Gewichts-Fortschritt */}
        {aktuellesGewicht !== null && (
          <div style={{ marginTop: "14px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "6px" }}>
              <span style={{ fontSize: "11px", color: "#555" }}>Fortschritt zum Ziel</span>
              <span style={{ fontSize: "16px", fontWeight: "bold", color: FARBEN.gewicht }}>
                {aktuellesGewicht.toFixed(1)} kg
                {gewichtsDelta !== null && Math.abs(gewichtsDelta) > 0.05 && (
                  <span style={{ fontSize: "11px", color: gewichtsDelta > 0 ? "#2ABA6A" : "#888", marginLeft: "6px" }}>
                    ({gewichtsDelta > 0 ? "+" : ""}{gewichtsDelta.toFixed(1)} kg)
                  </span>
                )}
              </span>
            </div>
            <div style={{ background: "#1A1D22", borderRadius: "4px", height: "6px", overflow: "hidden", position: "relative" }}>
              <div style={{
                width: `${Math.max(0, Math.min(100, fortschrittProzent))}%`,
                height: "100%", background: FARBEN.gewicht,
                borderRadius: "4px", transition: "width 0.4s",
              }} />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: "3px", fontSize: "9px", color: "#3A3E48" }}>
              <span>{data.ziele.startGewicht} kg</span>
              <span>{data.ziele.zielGewicht} kg</span>
            </div>
          </div>
        )}
      </div>

      {/* Datum-Navigation */}
      <div style={{ padding: "16px 28px 12px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px" }}>
        <button onClick={() => setAktivesDatum(addDays(aktivesDatum, -1))} style={{
          background: "transparent", border: "1px solid #1E2128", color: "#666",
          borderRadius: "6px", padding: "5px 10px", fontSize: "12px",
          cursor: "pointer", fontFamily: "inherit",
        }}>←</button>
        <div style={{ textAlign: "center", flex: 1 }}>
          <div style={{ fontSize: "10px", color: "#444", letterSpacing: "1px", textTransform: "uppercase" }}>
            {istHeute ? "Heute" : ""}
          </div>
          <div style={{ fontSize: "14px", fontWeight: "bold", color: "#D0CCC8" }}>{isoToLabel(aktivesDatum)}</div>
        </div>
        <button
          onClick={() => setAktivesDatum(addDays(aktivesDatum, 1))}
          disabled={aktivesDatum >= heuteIso()}
          style={{
            background: "transparent", border: "1px solid #1E2128",
            color: aktivesDatum >= heuteIso() ? "#252830" : "#666",
            borderRadius: "6px", padding: "5px 10px", fontSize: "12px",
            cursor: aktivesDatum >= heuteIso() ? "default" : "pointer", fontFamily: "inherit",
          }}>→</button>
      </div>

      {/* Tagtyp Toggle */}
      <div style={{ padding: "0 28px 14px" }}>
        <div style={{
          display: "inline-flex", background: "#14171C",
          border: "1px solid #1E2228", borderRadius: "8px", padding: "3px", gap: "3px",
        }}>
          {[["training", "🏋️ Trainingstag"], ["ruhe", "😴 Ruhetag"]].map(([key, label]) => (
            <button key={key} onClick={() => updateTag(aktivesDatum, { tagTyp: key })} style={{
              background: tag.tagTyp === key ? "#1E2228" : "transparent",
              border: `1px solid ${tag.tagTyp === key ? "#2A2D35" : "transparent"}`,
              color: tag.tagTyp === key ? "#F0EDE8" : "#444",
              borderRadius: "6px", padding: "5px 12px", fontSize: "11px",
              cursor: "pointer", fontFamily: "inherit",
            }}>{label}</button>
          ))}
        </div>
      </div>

      {/* Kcal & Protein Übersicht */}
      <div style={{ padding: "0 28px 18px" }}>
        <div style={{
          background: "#13161B", border: "1px solid #1D2028",
          borderRadius: "10px", padding: "16px",
        }}>
          {/* Kcal */}
          <div style={{ marginBottom: "14px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "6px" }}>
              <span style={{ fontSize: "11px", color: "#555", letterSpacing: "1px", textTransform: "uppercase" }}>Kalorien</span>
              <div>
                <span style={{ fontSize: "22px", fontWeight: "bold", color: FARBEN.kcal }}>{kcalSumme}</span>
                <span style={{ fontSize: "12px", color: "#444", marginLeft: "4px" }}>/ {kcalZiel}</span>
              </div>
            </div>
            <div style={{ background: "#0D0F12", borderRadius: "3px", height: "6px", overflow: "hidden" }}>
              <div style={{
                width: `${kcalProzent}%`, height: "100%",
                background: FARBEN.kcal, borderRadius: "3px", transition: "width 0.4s",
              }} />
            </div>
            <div style={{ marginTop: "5px", display: "flex", justifyContent: "space-between", fontSize: "10px" }}>
              <span style={{ color: "#3A3E48" }}>{Math.round(kcalProzent)}% erreicht</span>
              {kcalSumme > 0 && (
                <span style={{ color: kcalDelta >= 0 ? "#2ABA6A" : "#E84B2A", fontWeight: "bold" }}>
                  {kcalDelta >= 0 ? "+" : ""}{kcalDelta} kcal {kcalDelta >= 0 ? "Überschuss" : "fehlen"}
                </span>
              )}
            </div>
          </div>

          {/* Protein */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "6px" }}>
              <span style={{ fontSize: "11px", color: "#555", letterSpacing: "1px", textTransform: "uppercase" }}>Protein</span>
              <div>
                <span style={{ fontSize: "22px", fontWeight: "bold", color: FARBEN.protein }}>{proteinSumme}</span>
                <span style={{ fontSize: "12px", color: "#444", marginLeft: "4px" }}>/ {proteinZiel}g</span>
              </div>
            </div>
            <div style={{ background: "#0D0F12", borderRadius: "3px", height: "6px", overflow: "hidden" }}>
              <div style={{
                width: `${proteinProzent}%`, height: "100%",
                background: FARBEN.protein, borderRadius: "3px", transition: "width 0.4s",
              }} />
            </div>
            <div style={{ marginTop: "5px", fontSize: "10px", color: "#3A3E48" }}>
              {Math.round(proteinProzent)}% erreicht
              {proteinSumme >= proteinZiel && <span style={{ color: "#2ABA6A", marginLeft: "8px" }}>✓ Ziel erreicht</span>}
            </div>
          </div>
        </div>
      </div>

      {/* Mahlzeit hinzufügen */}
      <div style={{ padding: "0 28px 16px" }}>
        <div style={{ fontSize: "10px", letterSpacing: "2px", color: "#555", textTransform: "uppercase", marginBottom: "8px" }}>
          + Mahlzeit hinzufügen
        </div>
        <div style={{
          background: "#13161B", border: "1px solid #1D2028",
          borderRadius: "8px", padding: "12px",
          display: "flex", flexDirection: "column", gap: "8px",
        }}>
          <input
            type="text"
            value={mahlzeitName}
            onChange={(e) => setMahlzeitName(e.target.value)}
            placeholder="Name (z.B. Frühstück)"
            style={{
              background: "#0D0F12", border: "1px solid #1E2228",
              borderRadius: "6px", color: "#F0EDE8", fontSize: "13px",
              padding: "8px 10px", fontFamily: "inherit", outline: "none",
            }}
          />
          <div style={{ display: "flex", gap: "8px" }}>
            <div style={{ flex: 1, position: "relative" }}>
              <input
                type="number" inputMode="numeric"
                value={mahlzeitKcal}
                onChange={(e) => setMahlzeitKcal(e.target.value)}
                placeholder="kcal"
                style={{
                  background: "#0D0F12", border: "1px solid #1E2228",
                  borderRadius: "6px", color: FARBEN.kcal, fontSize: "13px", fontWeight: "bold",
                  padding: "8px 10px", fontFamily: "inherit", outline: "none", width: "100%",
                  boxSizing: "border-box",
                }}
              />
            </div>
            <div style={{ flex: 1 }}>
              <input
                type="number" inputMode="numeric"
                value={mahlzeitProtein}
                onChange={(e) => setMahlzeitProtein(e.target.value)}
                placeholder="Protein (g)"
                style={{
                  background: "#0D0F12", border: "1px solid #1E2228",
                  borderRadius: "6px", color: FARBEN.protein, fontSize: "13px", fontWeight: "bold",
                  padding: "8px 10px", fontFamily: "inherit", outline: "none", width: "100%",
                  boxSizing: "border-box",
                }}
              />
            </div>
            <button onClick={addMahlzeit} style={{
              background: tagFarbe, border: "none", color: "#fff",
              borderRadius: "6px", padding: "8px 16px",
              fontSize: "13px", fontWeight: "bold",
              cursor: "pointer", fontFamily: "inherit",
            }}>+</button>
          </div>
        </div>
      </div>

      {/* Mahlzeiten heute */}
      {tag.mahlzeiten.length > 0 && (
        <div style={{ padding: "0 28px 16px" }}>
          <div style={{ fontSize: "10px", letterSpacing: "2px", color: "#555", textTransform: "uppercase", marginBottom: "8px" }}>
            Mahlzeiten ({tag.mahlzeiten.length})
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            {tag.mahlzeiten.map((m, i) => (
              <div key={i} style={{
                background: "#13161B", border: "1px solid #1D2028",
                borderRadius: "8px", padding: "10px 12px",
                display: "flex", alignItems: "center", gap: "10px",
              }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: "13px", color: "#D0CCC8", marginBottom: "2px" }}>{m.name}</div>
                  <div style={{ fontSize: "10px", color: "#3A3E48" }}>{m.zeit}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: "13px", fontWeight: "bold", color: FARBEN.kcal }}>{m.kcal} kcal</div>
                  <div style={{ fontSize: "10px", color: FARBEN.protein, marginTop: "1px" }}>{m.protein}g Protein</div>
                </div>
                <button onClick={() => removeMahlzeit(i)} style={{
                  background: "transparent", border: "none", color: "#3A3E48",
                  fontSize: "16px", cursor: "pointer", padding: "0 4px",
                }}>✕</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Gewicht eintragen */}
      <div style={{ padding: "0 28px 16px" }}>
        <div style={{ fontSize: "10px", letterSpacing: "2px", color: "#555", textTransform: "uppercase", marginBottom: "8px" }}>
          ⚖ Tagesgewicht (morgens)
        </div>
        <div style={{
          background: "#13161B", border: "1px solid #1D2028",
          borderRadius: "8px", padding: "12px",
          display: "flex", alignItems: "center", gap: "10px",
        }}>
          <input
            type="number" inputMode="decimal" step="0.1"
            value={tag.gewicht}
            onChange={(e) => updateTag(aktivesDatum, { gewicht: e.target.value })}
            placeholder="—"
            style={{
              background: "#0D0F12", border: "1px solid #1E2228",
              borderRadius: "6px", color: FARBEN.gewicht,
              fontSize: "16px", fontWeight: "bold",
              padding: "8px 12px", width: "100px",
              fontFamily: "inherit", outline: "none", textAlign: "center",
            }}
          />
          <span style={{ fontSize: "12px", color: "#3A3E48" }}>kg</span>
          <span style={{ fontSize: "10px", color: "#3A3E48", marginLeft: "auto", fontStyle: "italic" }}>
            Am besten täglich nach dem Aufwachen
          </span>
        </div>
      </div>

      {/* 7-Tage Schnitt */}
      {schnitt7 > 0 && (
        <div style={{ padding: "0 28px 16px" }}>
          <div style={{
            background: "#0D1015", border: "1px solid #1A1D22",
            borderRadius: "8px", padding: "12px 14px",
            display: "flex", justifyContent: "space-between", alignItems: "center",
          }}>
            <div>
              <div style={{ fontSize: "10px", color: "#444", letterSpacing: "1px", textTransform: "uppercase" }}>7-Tage-Schnitt</div>
              <div style={{ fontSize: "14px", color: "#D0CCC8", fontWeight: "bold", marginTop: "2px" }}>{schnitt7} kcal</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: "10px", color: "#444" }}>vs. Ziel</div>
              <div style={{
                fontSize: "13px", fontWeight: "bold", marginTop: "2px",
                color: schnitt7Delta >= 0 ? "#2ABA6A" : "#E8A82A",
              }}>
                {schnitt7Delta >= 0 ? "+" : ""}{schnitt7Delta} kcal
              </div>
            </div>
          </div>
          <div style={{ fontSize: "10px", color: "#3A3E48", marginTop: "6px", lineHeight: 1.5, paddingLeft: "2px" }}>
            {schnitt7Delta < 0
              ? "📉 Du isst im Schnitt unter Ziel — daher noch kein Aufbau."
              : schnitt7Delta < 500
                ? "✓ Sauberer Überschuss — ideal für Lean Bulk."
                : "⚠ Hoher Überschuss — Risiko für mehr Fett als Muskel."}
          </div>
        </div>
      )}

      {/* Verlauf */}
      <div style={{ padding: "0 28px 0" }}>
        <button onClick={() => setZeigeVerlauf(!zeigeVerlauf)} style={{
          width: "100%",
          background: "#14171C", border: "1px solid #1E2228",
          borderRadius: "8px", padding: "11px 14px",
          color: "#D0CCC8", fontSize: "12px",
          cursor: "pointer", fontFamily: "inherit",
          display: "flex", justifyContent: "space-between", alignItems: "center",
        }}>
          <span>📊 14-Tage-Verlauf</span>
          <span style={{ color: "#444" }}>{zeigeVerlauf ? "▲" : "▼"}</span>
        </button>
        {zeigeVerlauf && (
          <div style={{
            background: "#13161B", border: "1px solid #1E2228",
            borderTop: "none", borderRadius: "0 0 8px 8px",
            padding: "10px 14px",
          }}>
            {verlaufStats.slice().reverse().map((s) => {
              const istHeuteRow = s.iso === heuteIso();
              const istAktivRow = s.iso === aktivesDatum;
              const erfuelltKcal = s.kcal >= s.ziel * 0.95;
              return (
                <div
                  key={s.iso}
                  onClick={() => setAktivesDatum(s.iso)}
                  style={{
                    padding: "8px 0",
                    borderBottom: "1px solid #161820",
                    display: "flex", alignItems: "center", gap: "10px",
                    cursor: "pointer",
                    opacity: istAktivRow ? 1 : 0.85,
                  }}
                >
                  <div style={{
                    width: "8px", height: "8px", borderRadius: "50%",
                    background: s.tagTyp === "training" ? FARBEN.training : FARBEN.ruhe,
                    flexShrink: 0,
                  }} />
                  <div style={{ flex: 1, fontSize: "12px", color: istHeuteRow ? "#F0EDE8" : "#888", fontWeight: istHeuteRow ? "bold" : "normal" }}>
                    {isoToShort(s.iso)} {istHeuteRow && <span style={{ fontSize: "9px", color: "#666" }}>(heute)</span>}
                  </div>
                  <div style={{ fontSize: "11px", color: s.kcal === 0 ? "#2A2D35" : erfuelltKcal ? "#2ABA6A" : "#E8A82A", minWidth: "70px", textAlign: "right" }}>
                    {s.kcal > 0 ? `${s.kcal} kcal` : "—"}
                  </div>
                  <div style={{ fontSize: "11px", color: s.prot === 0 ? "#2A2D35" : "#E84B2A", minWidth: "40px", textAlign: "right" }}>
                    {s.prot > 0 ? `${s.prot}g` : "—"}
                  </div>
                  <div style={{ fontSize: "11px", color: s.gewicht ? FARBEN.gewicht : "#2A2D35", minWidth: "50px", textAlign: "right", fontWeight: "bold" }}>
                    {s.gewicht ? `${s.gewicht} kg` : "—"}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Ziele */}
      <div style={{ padding: "12px 28px 0" }}>
        <button onClick={() => setZeigeZiele(!zeigeZiele)} style={{
          background: "transparent", border: "none", color: "#3A3E48",
          fontSize: "11px", cursor: "pointer", fontFamily: "inherit",
        }}>⚙ Ziele anpassen {zeigeZiele ? "▲" : "▼"}</button>
        {zeigeZiele && (
          <div style={{
            marginTop: "10px",
            background: "#13161B", border: "1px solid #1E2228",
            borderRadius: "8px", padding: "14px",
            display: "flex", flexDirection: "column", gap: "10px",
          }}>
            {[
              ["kcalTraining", "kcal Trainingstag", FARBEN.kcal],
              ["kcalRuhe", "kcal Ruhetag", FARBEN.kcal],
              ["protein", "Protein (g)", FARBEN.protein],
              ["startGewicht", "Start-Gewicht (kg)", FARBEN.gewicht],
              ["zielGewicht", "Ziel-Gewicht (kg)", FARBEN.gewicht],
            ].map(([key, label, farbe]) => (
              <div key={key} style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <span style={{ fontSize: "11px", color: "#5A6270", flex: 1 }}>{label}</span>
                <input
                  type="number" inputMode="decimal"
                  value={data.ziele[key]}
                  onChange={(e) => setData((d) => ({ ...d, ziele: { ...d.ziele, [key]: parseFloat(e.target.value) || 0 } }))}
                  style={{
                    background: "#0D0F12", border: "1px solid #1E2228",
                    borderRadius: "6px", color: farbe, fontSize: "13px", fontWeight: "bold",
                    padding: "5px 8px", width: "80px",
                    fontFamily: "inherit", outline: "none", textAlign: "center",
                  }}
                />
              </div>
            ))}
            <div style={{ fontSize: "10px", color: "#3A3E48", marginTop: "4px", lineHeight: 1.5 }}>
              Tipp: Die Standardwerte sind auf deinen Lean Bulk (76 → 80 kg) berechnet. Anpassen nur, wenn nötig.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
