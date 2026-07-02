import { useState, useEffect, useRef } from "react";

/* ----- POCKET SALARY · Mission Control edition -----
   Aesthetic: Tesla/SpaceX minimalism — near-black, one electric accent,
   mono telemetry labels, huge numbers, playful mission language.
   Interactions: count-up numbers, staggered split telemetry,
   hold-to-launch payday, rockets riding progress bars.
   Rules unchanged: tithe first → refill mode → salary → 5% big stuff → fund cap (52×weekly) → invest.
*/
const T = {
  bg: "#07090D", panel: "#10141B", panel2: "#161B24", line: "#232B38",
  text: "#F2F5F9", soft: "#8B95A6",
  accent: "#4DC3FF", accentDeep: "#2196E8",
  amber: "#FFB84D", amberDeep: "#E89A2B",
  mint: "#54E3A6", violet: "#A78BFA",
  glowA: "0 0 24px rgba(77,195,255,.25)",
};

const fmt = (n) => "$" + (Math.abs(n) >= 1000 ? Math.round(n).toLocaleString() : n.toLocaleString(undefined, { maximumFractionDigits: 2 }));
const uid = () => Math.random().toString(36).slice(2, 9);

/* count-up number — makes every value feel alive */
function CountUp({ value, format = fmt, style }) {
  const [disp, setDisp] = useState(value);
  const prev = useRef(value);
  useEffect(() => {
    const from = prev.current, to = value;
    prev.current = value;
    if (from === to) return;
    const t0 = performance.now(), dur = 650;
    let raf;
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      setDisp(from + (to - from) * e);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <span style={style}>{format(disp)}</span>;
}

/* mono telemetry label */
const Tag = ({ children, color = T.soft }) => (
  <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 10.5, fontWeight: 700, letterSpacing: 3, color, textTransform: "uppercase" }}>{children}</div>
);

const Card = ({ children, style, onClick }) => (
  <div onClick={onClick} className="card" style={{ background: T.panel, borderRadius: 20, padding: 18, border: `1px solid ${T.line}`, ...style }}>{children}</div>
);

const Btn = ({ children, onClick, kind = "accent", style }) => (
  <button className="press" onClick={onClick} style={{
    width: "100%", padding: "16px 18px", borderRadius: 16, fontSize: 15, fontWeight: 700,
    fontFamily: "'Space Grotesk',sans-serif", letterSpacing: 1,
    background: kind === "accent" ? `linear-gradient(135deg, ${T.accent}, ${T.accentDeep})` : kind === "ghost" ? "transparent" : T.panel2,
    color: kind === "accent" ? "#04121F" : T.text,
    border: kind === "ghost" ? `1px solid ${T.line}` : "none",
    boxShadow: kind === "accent" ? T.glowA : "none",
    textTransform: "uppercase", ...style,
  }}>{children}</button>
);

const Row = ({ k, v, warn, good, big, delay }) => (
  <div className="anim" style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: "9px 0", borderBottom: `1px solid ${T.line}`, animation: delay != null ? `rise .4s ${delay}ms both` : "none" }}>
    <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 12, fontWeight: 600, letterSpacing: 1, color: warn ? T.amber : good ? T.mint : T.soft, textTransform: "uppercase" }}>{k}</span>
    <span style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: big ? 24 : 15, color: warn ? T.amber : good ? T.mint : T.text }}>{v}</span>
  </div>
);

/* progress bar with a rocket riding it */
const RocketBar = ({ pct, color = T.accent }) => (
  <div style={{ position: "relative", height: 22, marginTop: 8 }}>
    <div style={{ position: "absolute", top: 9, left: 0, right: 0, height: 4, background: T.line, borderRadius: 99 }} />
    <div style={{ position: "absolute", top: 9, left: 0, width: `${Math.min(100, pct)}%`, height: 4, background: `linear-gradient(90deg, transparent, ${color})`, borderRadius: 99, transition: "width .6s cubic-bezier(.2,.8,.2,1)", boxShadow: `0 0 10px ${color}66` }} />
    <div style={{ position: "absolute", top: 0, left: `calc(${Math.min(100, pct)}% - 10px)`, transition: "left .6s cubic-bezier(.2,.8,.2,1)", fontSize: 15, transform: "rotate(45deg)" }}>🚀</div>
  </div>
);

/* hold-to-confirm — Tesla-style deliberate action */
function HoldButton({ label, holdLabel, onDone }) {
  const [p, setP] = useState(0);
  const timer = useRef(null);
  const start = () => {
    const t0 = performance.now();
    timer.current = setInterval(() => {
      const pct = Math.min(100, ((performance.now() - t0) / 900) * 100);
      setP(pct);
      if (pct >= 100) { clearInterval(timer.current); setP(0); onDone(); }
    }, 16);
  };
  const stop = () => { clearInterval(timer.current); setP(0); };
  return (
    <button className="press" onPointerDown={start} onPointerUp={stop} onPointerLeave={stop}
      style={{ width: "100%", padding: "18px", borderRadius: 16, position: "relative", overflow: "hidden", background: T.panel2, border: `1px solid ${T.accent}55`, color: T.text, fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: 15, letterSpacing: 1.5, textTransform: "uppercase" }}>
      <div style={{ position: "absolute", inset: 0, width: `${p}%`, background: `linear-gradient(135deg, ${T.accent}, ${T.accentDeep})`, transition: p === 0 ? "width .3s" : "none" }} />
      <span style={{ position: "relative", color: p > 45 ? "#04121F" : T.text }}>{p > 0 ? holdLabel : label}</span>
    </button>
  );
}

/* ----- split engine (unchanged constitution) ----- */
function computeSplit(amount, S) {
  const tithe = amount * (S.tithePct / 100);
  let rest = amount - tithe;
  const parts = { tithe, salary: 0, ef: 0, bigstuff: 0, invest: 0 };
  if (S.refillMode && S.ef < S.efTarget) {
    const need = S.efTarget - S.ef;
    parts.ef = Math.min(rest, need);
    parts.invest = rest - parts.ef;
    return parts;
  }
  const salaryNeed = Math.max(0, S.salaryTarget - S.salary);
  parts.salary = Math.min(rest, salaryNeed);
  rest -= parts.salary;
  if (S.goalCount > 0) { parts.bigstuff = Math.min(rest, amount * (S.bigPct / 100)); rest -= parts.bigstuff; }
  const efNeed = Math.max(0, S.efTarget - S.ef);
  parts.ef = Math.min(rest, efNeed);
  parts.invest = rest - parts.ef;
  return parts;
}

const Sheet = ({ title, children, onClose }) => (
  <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "#000000AA", backdropFilter: "blur(3px)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 50 }}>
    <div onClick={(e) => e.stopPropagation()} className="anim" style={{ background: T.panel, width: "100%", maxWidth: 430, maxHeight: "88vh", overflowY: "auto", borderRadius: "24px 24px 0 0", padding: "20px 20px 30px", border: `1px solid ${T.line}`, borderBottom: "none", animation: "sheetUp .3s cubic-bezier(.2,.8,.2,1)" }}>
      <div style={{ width: 44, height: 4, background: T.line, borderRadius: 99, margin: "0 auto 16px" }} />
      <Tag color={T.accent}>{title}</Tag>
      <div style={{ height: 12 }} />
      {children}
    </div>
  </div>
);

const inputBase = {
  fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, borderRadius: 14,
  border: `1px solid ${T.line}`, background: T.panel2, color: T.text,
};

/* ----- Today ----- */
function Today({ weekly, paidThisWeek, runwayWeeks, refillMode, ef, efTarget, titheDue, streakOn, streakOf, passes, openIncome, onDip, goTab }) {
  return (
    <div className="anim" style={{ animation: "rise .4s ease" }}>
      <div style={{ textAlign: "center", padding: "46px 0 22px" }}>
        <Tag>{paidThisWeek ? "◉ STATUS · NOMINAL" : "◉ PAYDAY READY"}</Tag>
        <div className="anim" style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, lineHeight: 1, fontSize: 78, letterSpacing: -2, margin: "14px 0 8px", color: paidThisWeek ? T.text : T.accent, textShadow: paidThisWeek ? "none" : T.glowA, animation: "breathe 5s ease-in-out infinite" }}>
          {paidThisWeek ? "PAID ✓" : <CountUp value={weekly} />}
        </div>
        <div style={{ fontSize: 14, color: T.soft, fontWeight: 500 }}>
          {paidThisWeek ? `${fmt(weekly)} is yours — spend it, don't log it` : "hold to launch on the Payday tab"}
        </div>
      </div>

      {refillMode && (
        <Card style={{ border: `1px solid ${T.amber}55`, marginBottom: 12, padding: "14px 16px" }}>
          <Tag color={T.amber}>🛡 SHIELD REBUILD IN PROGRESS</Tag>
          <div style={{ fontSize: 13, color: T.soft, fontWeight: 500, marginTop: 6 }}>After tithe, every cent refills the fund. Auto-resumes at {fmt(efTarget)}.</div>
          <RocketBar pct={(ef / efTarget) * 100} color={T.amber} />
        </Card>
      )}

      {titheDue > 0.5 && (
        <Card style={{ marginBottom: 12, padding: "14px 16px", display: "flex", alignItems: "center", gap: 12, border: `1px solid ${T.violet}44` }}>
          <span style={{ fontSize: 20 }}>🙏</span>
          <div style={{ flex: 1 }}>
            <Tag color={T.violet}>FIRST FRUITS</Tag>
            <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: 18 }}><CountUp value={titheDue} /></div>
          </div>
          <button className="press" onClick={goTab} style={{ padding: "10px 16px", borderRadius: 12, background: T.violet, color: "#0B0D12", fontWeight: 700, fontSize: 13, fontFamily: "'Space Grotesk',sans-serif" }}>GIVE →</button>
        </Card>
      )}

      <div style={{ display: "flex", gap: 12 }}>
        <Card style={{ flex: 1, padding: 16 }}>
          <Tag>RUNWAY</Tag>
          <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 30, fontWeight: 700, margin: "6px 0 2px" }}>{runwayWeeks}<span style={{ fontSize: 15, color: T.soft }}> wks</span></div>
          <div style={{ fontSize: 11.5, color: T.soft }}>life continues, income or not</div>
        </Card>
        <Card style={{ flex: 1, padding: 16 }}>
          <Tag>SHIELD</Tag>
          <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 30, fontWeight: 700, margin: "6px 0 2px", color: ef >= efTarget ? T.mint : T.text }}>{Math.round((ef / efTarget) * 100)}%</div>
          <RocketBar pct={(ef / efTarget) * 100} color={ef >= efTarget ? T.mint : T.accent} />
        </Card>
      </div>

      <div style={{ marginTop: 18 }}>
        <Btn onClick={openIncome}>+ Incoming funds</Btn>
      </div>

      <div style={{ textAlign: "center", marginTop: 18 }}>
        <Tag>{streakOn}/{streakOf} WEEKS NOMINAL · {passes} SCREW-IT {passes === 1 ? "PASS" : "PASSES"}</Tag>
        <button onClick={onDip} style={{ background: "none", color: T.soft, fontWeight: 600, fontSize: 12, textDecoration: "underline", marginTop: 8, fontFamily: "'Space Grotesk',sans-serif" }}>
          anomaly report: I dipped beyond my weekly
        </button>
      </div>
    </div>
  );
}

/* ----- Payday ----- */
function Payday({ weekly, salary, salaryTarget, refillMode, paidThisWeek, nextWeekDebt, repay, titheDue, onPay, onTithe }) {
  const pay = Math.max(0, weekly - nextWeekDebt - (repay.weeksLeft > 0 ? repay.perWeek : 0));
  const fromEF = salary < pay;
  return (
    <div className="anim" style={{ animation: "rise .4s ease" }}>
      <div style={{ padding: "22px 0 4px" }}>
        <Tag color={T.accent}>SUNDAY SEQUENCE</Tag>
        <h2 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 30, fontWeight: 700, margin: "6px 0 2px" }}>Launch checklist</h2>
        <p style={{ color: T.soft, fontSize: 14, marginTop: 2 }}>Two steps. Then close the app and live your week.</p>
      </div>

      <Card style={{ marginBottom: 12, border: titheDue > 0.5 ? `1px solid ${T.violet}44` : `1px solid ${T.line}` }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <Tag color={T.violet}>STEP 1 · FIRST FRUITS</Tag>
            <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: 20, marginTop: 4 }}>{titheDue > 0.5 ? <CountUp value={titheDue} /> : "All given ✓"}</div>
          </div>
          {titheDue > 0.5 && <button className="press" onClick={onTithe} style={{ padding: "12px 18px", borderRadius: 12, background: T.violet, color: "#0B0D12", fontWeight: 700, fontFamily: "'Space Grotesk',sans-serif", fontSize: 13 }}>MARK GIVEN</button>}
        </div>
      </Card>

      <Card style={{ marginBottom: 14 }}>
        <Tag color={T.accent}>STEP 2 · PAY YOURSELF</Tag>
        <div style={{ height: 6 }} />
        <Row k="This week's salary" v={fmt(pay)} big />
        {nextWeekDebt > 0 && <Row k="dipped last week" v={`−${fmt(nextWeekDebt)}`} warn />}
        {repay.weeksLeft > 0 && <Row k={`repay plan · ${repay.weeksLeft} wks left`} v={`−${fmt(repay.perWeek)}`} warn />}
        <Row k="source" v={fromEF ? "Emergency fund 🛡" : "Salary wallet"} warn={fromEF} />
        <Row k="salary wallet after" v={fromEF ? fmt(0) : `${fmt(salary - pay)} / ${fmt(salaryTarget)}`} />
        {fromEF && <div style={{ fontSize: 12.5, color: T.amber, fontWeight: 600, paddingTop: 10 }}>Dry-spell mode: same {fmt(weekly)}, same Sunday. Nothing about your life changes. Next earnings rebuild the shield first.</div>}
      </Card>

      {paidThisWeek
        ? <Btn kind="ghost" onClick={() => {}}>PAID THIS WEEK ✓ — SEE YOU SUNDAY</Btn>
        : <HoldButton label={`Hold to transfer ${fmt(pay)}`} holdLabel="Launching…" onDone={onPay} />}
      <p style={{ textAlign: "center", fontSize: 12.5, color: T.soft, marginTop: 14 }}>
        Make the real bank transfer, confirm here. Then: no logging, no categories, no guilt.
      </p>
    </div>
  );
}

/* ----- Big stuff ----- */
function BigStuff({ goals, wishlist, promote, removeWish, openWish }) {
  return (
    <div className="anim" style={{ animation: "rise .4s ease" }}>
      <div style={{ padding: "22px 0 4px" }}>
        <Tag color={T.accent}>PAYLOAD BAY</Tag>
        <h2 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 30, fontWeight: 700, margin: "6px 0 2px" }}>Big stuff</h2>
        <p style={{ color: T.soft, fontSize: 14, marginTop: 2 }}>Fed by the 5% trickle. Work well, want well.</p>
      </div>

      <Card style={{ marginBottom: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
          <Tag>ACTIVE MISSIONS</Tag>
          <Tag color={goals.length >= 3 ? T.amber : T.soft}>{goals.length}/3 SLOTS</Tag>
        </div>
        {goals.length === 0 && <div style={{ fontSize: 13, color: T.soft, padding: "8px 0" }}>No missions. Promote a want from the wishlist.</div>}
        {goals.map((g) => {
          const funded = g.saved >= g.cost;
          return (
            <div key={g.id} style={{ padding: "12px 0", borderBottom: `1px solid ${T.line}` }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ fontWeight: 700, fontSize: 15, fontFamily: "'Space Grotesk',sans-serif" }}>{g.name}</span>
                <span style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: 15, color: funded ? T.mint : T.text }}>
                  <CountUp value={g.saved} /> <span style={{ color: T.soft, fontWeight: 500 }}>/ {fmt(g.cost)}</span>
                </span>
              </div>
              {!funded && <RocketBar pct={(g.saved / g.cost) * 100} />}
              {funded && (
                <button className="press" onClick={() => promote.buy(g.id)} style={{ marginTop: 10, width: "100%", padding: 12, borderRadius: 12, background: `linear-gradient(135deg, ${T.mint}, #2FBF83)`, color: "#04231A", fontWeight: 700, fontFamily: "'Space Grotesk',sans-serif", fontSize: 14, letterSpacing: 1 }}>
                  MISSION COMPLETE — BUY IT GUILT-FREE 🎉
                </button>
              )}
            </div>
          );
        })}
      </Card>

      <Card>
        <Tag>WISHLIST · CAPTURED, NOT COMMITTED</Tag>
        <div style={{ height: 6 }} />
        {wishlist.length === 0 && <div style={{ fontSize: 13, color: T.soft, padding: "4px 0 10px" }}>Empty. Want something big? Park it here instead of buying it tonight.</div>}
        {wishlist.map((w) => (
          <div key={w.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0", borderBottom: `1px solid ${T.line}` }}>
            <div style={{ flex: 1, fontWeight: 700, fontSize: 14, fontFamily: "'Space Grotesk',sans-serif" }}>{w.name}<span style={{ color: T.soft, fontWeight: 500 }}> · {fmt(w.cost)}</span></div>
            <button className="press" onClick={() => promote.up(w.id)}
              style={{ padding: "8px 14px", borderRadius: 10, background: goals.length < 3 ? `${T.accent}22` : T.panel2, color: goals.length < 3 ? T.accent : T.soft, fontWeight: 700, fontSize: 12, fontFamily: "'Space Grotesk',sans-serif", border: `1px solid ${goals.length < 3 ? T.accent + "55" : T.line}` }}>
              {goals.length < 3 ? "PROMOTE ↑" : "SLOTS FULL"}
            </button>
            <button onClick={() => removeWish(w.id)} style={{ background: "none", color: T.soft, fontSize: 15, padding: 4 }} aria-label={`Remove ${w.name}`}>✕</button>
          </div>
        ))}
        <div style={{ marginTop: 14 }}>
          <Btn kind="ghost" onClick={openWish}>+ Capture a want</Btn>
        </div>
        {goals.length >= 3 && <div style={{ fontSize: 11.5, color: T.amber, fontWeight: 600, marginTop: 10 }}>All 3 slots occupied. Retire a mission (Setup) — its savings transfer, nothing is lost.</div>}
      </Card>
    </div>
  );
}

/* ----- Setup ----- */
function Setup({ weekly, setWeekly, tithePct, setTithePct, bigPct, setBigPct, salaryTarget, setSalaryTarget, efTarget, invest, ef, goals, retire, sample }) {
  const [amt, setAmt] = useState("1000");
  const parts = sample(parseFloat(amt) || 0);
  return (
    <div className="anim" style={{ animation: "rise .4s ease" }}>
      <div style={{ padding: "22px 0 4px" }}>
        <Tag color={T.accent}>FLIGHT RULES</Tag>
        <h2 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 30, fontWeight: 700, margin: "6px 0 2px" }}>The constitution</h2>
        <p style={{ color: T.soft, fontSize: 14, marginTop: 2 }}>Decide once, calmly. The split runs itself forever.</p>
      </div>

      <Card style={{ marginBottom: 12 }}>
        {[
          { label: "WEEKLY SALARY", val: weekly, set: setWeekly, hint: "per week" },
          { label: "TITHE — FIRST, ALWAYS", val: tithePct, set: setTithePct, hint: "% of every earning" },
          { label: "BIG STUFF TRICKLE", val: bigPct, set: setBigPct, hint: "% of every earning" },
          { label: "SALARY WALLET TARGET", val: salaryTarget, set: setSalaryTarget, hint: "paydays ahead" },
        ].map((r) => (
          <div key={r.label} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0", borderBottom: `1px solid ${T.line}` }}>
            <div style={{ flex: 1 }}><Tag>{r.label}</Tag><div style={{ fontSize: 11.5, color: T.soft, marginTop: 2 }}>{r.hint}</div></div>
            <input inputMode="decimal" value={r.val} onChange={(e) => r.set(parseFloat(e.target.value) || 0)}
              style={{ ...inputBase, width: 96, textAlign: "right", fontSize: 18, padding: "10px 12px" }} />
          </div>
        ))}
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0" }}>
          <div style={{ flex: 1 }}><Tag>SHIELD CAP · AUTO</Tag><div style={{ fontSize: 11.5, color: T.soft, marginTop: 2 }}>52 × weekly = 12 months of paydays</div></div>
          <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: 18 }}>{fmt(efTarget)}</div>
        </div>
      </Card>

      <Card style={{ marginBottom: 12 }}>
        <Tag color={T.accent}>SIMULATOR — IF I EARN…</Tag>
        <input inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value.replace(/[^0-9.]/g, ""))}
          style={{ ...inputBase, width: "100%", fontSize: 26, textAlign: "center", padding: 10, margin: "10px 0 6px" }} />
        <Row k="🙏 tithe" v={fmt(parts.tithe)} />
        {parts.salary > 0 && <Row k="👛 salary wallet" v={fmt(parts.salary)} />}
        {parts.bigstuff > 0 && <Row k="🎁 big stuff" v={fmt(parts.bigstuff)} />}
        {parts.ef > 0 && <Row k="🛡 emergency fund" v={fmt(parts.ef)} good />}
        {parts.invest > 0 && <Row k="📈 investments" v={fmt(parts.invest)} good />}
      </Card>

      <Card style={{ marginBottom: 12 }}>
        <Tag>ONE-WAY VAULTS 🔒</Tag>
        <div style={{ height: 6 }} />
        <Row k="🛡 emergency fund" v={<CountUp value={ef} />} />
        <Row k="📈 investments" v={<CountUp value={invest} />} />
        <div style={{ fontSize: 12, color: T.soft, marginTop: 10 }}>No withdraw button. On purpose. The app physically cannot raid these.</div>
      </Card>

      <Card>
        <Tag>MISSIONS ({goals.length}/3)</Tag>
        <div style={{ height: 6 }} />
        {goals.length === 0 && <div style={{ fontSize: 13, color: T.soft }}>None active.</div>}
        {goals.map((g) => (
          <div key={g.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderBottom: `1px solid ${T.line}` }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 14, fontFamily: "'Space Grotesk',sans-serif" }}>{g.name}</div>
              <div style={{ fontSize: 12, color: T.soft }}>{fmt(g.saved)} / {fmt(g.cost)}</div>
            </div>
            <button className="press" onClick={() => retire(g.id)} style={{ padding: "8px 12px", borderRadius: 10, background: `${T.amber}1A`, color: T.amber, fontWeight: 700, fontSize: 11.5, fontFamily: "'Space Grotesk',sans-serif", border: `1px solid ${T.amber}44` }}>
              RETIRE → FUNDS MOVE ON
            </button>
          </div>
        ))}
      </Card>
    </div>
  );
}

/* ----- Sheets ----- */
function IncomeSheet({ sample, onLog, onClose }) {
  const [amt, setAmt] = useState("");
  const n = parseFloat(amt) || 0;
  const parts = sample(n);
  const rows = [
    { k: "🙏 tithe — first, always", v: parts.tithe, show: n > 0 },
    { k: "👛 salary wallet", v: parts.salary, show: parts.salary > 0 },
    { k: "🎁 big stuff", v: parts.bigstuff, show: parts.bigstuff > 0 },
    { k: "🛡 emergency fund", v: parts.ef, show: parts.ef > 0, good: true },
    { k: "📈 investments", v: parts.invest, show: parts.invest > 0, good: true },
  ].filter((r) => r.show);
  return (
    <Sheet title="INCOMING FUNDS 🛰" onClose={onClose}>
      <input autoFocus inputMode="decimal" placeholder="0" value={amt}
        onChange={(e) => setAmt(e.target.value.replace(/[^0-9.]/g, ""))}
        style={{ ...inputBase, width: "100%", fontSize: 44, textAlign: "center", padding: 12, borderRadius: 18, color: T.accent, marginBottom: 12 }} />
      {n > 0 && (
        <div key={Math.floor(n)} style={{ background: T.panel2, borderRadius: 16, padding: "4px 14px", marginBottom: 14, border: `1px solid ${T.line}` }}>
          {rows.map((r, i) => <Row key={r.k} k={r.k} v={fmt(r.v)} good={r.good} delay={i * 70} />)}
        </div>
      )}
      <Btn onClick={() => n > 0 && onLog(n)}>Confirm split — zero decisions</Btn>
      <p style={{ fontSize: 12, color: T.soft, textAlign: "center", marginTop: 10 }}>
        Every earning. Every time. Same rules for $50 or $5,000.
      </p>
    </Sheet>
  );
}

function WishSheet({ onAdd, onClose }) {
  const [name, setName] = useState("");
  const [cost, setCost] = useState("");
  return (
    <Sheet title="CAPTURE THE WANT ✍️" onClose={onClose}>
      <input autoFocus placeholder="What is it? e.g. new phone" value={name} onChange={(e) => setName(e.target.value)}
        style={{ ...inputBase, width: "100%", padding: 14, fontSize: 15, fontWeight: 600, marginBottom: 12, fontFamily: "'Space Grotesk',sans-serif" }} />
      <input inputMode="decimal" placeholder="What does it cost?" value={cost}
        onChange={(e) => setCost(e.target.value.replace(/[^0-9.]/g, ""))}
        style={{ ...inputBase, width: "100%", fontSize: 28, textAlign: "center", padding: 12, marginBottom: 12 }} />
      <Btn kind="ghost" onClick={() => name && parseFloat(cost) > 0 && onAdd(name, parseFloat(cost))}>Save to wishlist — no commitment tonight</Btn>
      <p style={{ fontSize: 12, color: T.soft, textAlign: "center", marginTop: 10 }}>
        Captured wants become plans. Suppressed wants become impulse buys.
      </p>
    </Sheet>
  );
}

function RecoverSheet({ over, setOver, weekly, nextWeekDebt, passes, onPick, onClose }) {
  return (
    <Sheet title="ANOMALY REPORT — NO BIG DEAL" onClose={onClose}>
      <p style={{ fontSize: 14, color: T.soft, marginTop: -4, marginBottom: 10 }}>How much did you go over your weekly?</p>
      <input autoFocus inputMode="decimal" placeholder="0" value={over}
        onChange={(e) => setOver(e.target.value.replace(/[^0-9.]/g, ""))}
        style={{ ...inputBase, width: "100%", fontSize: 34, textAlign: "center", padding: 12, marginBottom: 14 }} />
      {parseFloat(over) > 0 && (
        <div style={{ display: "grid", gap: 10 }}>
          <Btn kind="ghost" onClick={() => onPick("borrow")}>Borrow from next week → payday {fmt(Math.max(0, weekly - nextWeekDebt - parseFloat(over)))}</Btn>
          <Btn kind="ghost" onClick={() => onPick("spread")}>Spread it → {fmt(Math.ceil(parseFloat(over) / 4))}/wk lighter × 4 weeks</Btn>
          <Btn kind="ghost" onClick={() => passes > 0 && onPick("pass")} style={{ opacity: passes > 0 ? 1 : 0.4, borderColor: `${T.amber}55`, color: T.amber }}>
            🃏 Screw-it pass ({passes} left) — forgiven
          </Btn>
        </div>
      )}
      <p style={{ fontSize: 12, color: T.soft, textAlign: "center", marginTop: 12 }}>
        You caught it — that's the whole game. The vaults are never touched.
      </p>
    </Sheet>
  );
}

/* ----- App ----- */
export default function App() {
  const [weekly, setWeekly] = useState(200);
  const [tithePct, setTithePct] = useState(10);
  const [bigPct, setBigPct] = useState(5);
  const [salaryTarget, setSalaryTarget] = useState(800);
  const efTarget = weekly * 52;
  const [salary, setSalary] = useState(620);
  const [ef, setEf] = useState(4800);
  const [invest, setInvest] = useState(1250);
  const [titheDue, setTitheDue] = useState(34);
  const [refillMode, setRefillMode] = useState(false);
  const [goals, setGoals] = useState([
    { id: "g1", name: "📱 New phone", cost: 900, saved: 310 },
    { id: "g2", name: "💻 MacBook", cost: 2400, saved: 540 },
  ]);
  const [wishlist, setWishlist] = useState([{ id: "wl1", name: "🎧 Headphones", cost: 250 }]);
  const [paidThisWeek, setPaidThisWeek] = useState(false);
  const [nextWeekDebt, setNextWeekDebt] = useState(0);
  const [repay, setRepay] = useState({ perWeek: 0, weeksLeft: 0 });
  const [passes, setPasses] = useState(2);
  const [streakOn, setStreakOn] = useState(9);
  const [streakOf, setStreakOf] = useState(11);
  const [tab, setTab] = useState("home");
  const [sheet, setSheet] = useState(null);
  const [over, setOver] = useState("");
  const [toast, setToast] = useState(null);

  const runwayWeeks = Math.floor((salary + ef) / weekly);
  const ping = (msg) => { setToast(msg); setTimeout(() => setToast(null), 3000); };

  const splitState = { tithePct, bigPct, salaryTarget, salary, efTarget, ef, refillMode, goalCount: goals.length };
  const sample = (n) => computeSplit(n, splitState);

  const logIncome = (n) => {
    const p = computeSplit(n, splitState);
    setTitheDue((t) => t + p.tithe);
    setSalary((s) => s + p.salary);
    setInvest((v) => v + p.invest);
    setEf((e) => {
      const ne = e + p.ef;
      if (refillMode && ne >= efTarget) setRefillMode(false);
      return ne;
    });
    if (p.bigstuff > 0 && goals.length > 0) {
      const per = p.bigstuff / goals.length;
      setGoals((gs) => gs.map((g) => ({ ...g, saved: g.saved + per })));
    }
    setSheet(null);
    ping(refillMode && ef + p.ef < efTarget
      ? `${fmt(n)} received — shield rebuild: ${fmt(p.ef)} to the fund 🛡`
      : `${fmt(n)} received — split executed, zero decisions ✅`);
  };

  const runPayday = () => {
    const pay = Math.max(0, weekly - nextWeekDebt - (repay.weeksLeft > 0 ? repay.perWeek : 0));
    if (salary >= pay) setSalary((s) => s - pay);
    else { setEf((e) => Math.max(0, e - pay)); setRefillMode(true); }
    setPaidThisWeek(true);
    setNextWeekDebt(0);
    setRepay((r) => (r.weeksLeft > 1 ? { ...r, weeksLeft: r.weeksLeft - 1 } : { perWeek: 0, weeksLeft: 0 }));
    setStreakOn((n) => n + 1);
    setStreakOf((n) => n + 1);
    setTab("home");
    ping(`Transferred ${fmt(pay)}. ${streakOn + 1} weeks nominal — spend it freely 🚀`);
    setTimeout(() => setPaidThisWeek(false), 20000); // demo: next Sunday arrives fast
  };

  const recover = (mode) => {
    const o = parseFloat(over) || 0;
    if (o <= 0) return;
    if (mode === "borrow") { setNextWeekDebt((d) => d + o); ping("Handled — auto-deducted next Sunday."); }
    if (mode === "spread") { setRepay((r) => ({ perWeek: r.perWeek + Math.ceil(o / 4), weeksLeft: 4 })); ping(`On a plan: ${fmt(Math.ceil(o / 4))}/wk lighter × 4 weeks.`); }
    if (mode === "pass") { setPasses((p) => p - 1); ping("Pass used. Zero judgment — the vaults never noticed 🤝"); }
    setOver(""); setSheet(null);
  };

  const promote = {
    up: (wid) => {
      if (goals.length >= 3) { ping("All 3 slots occupied — retire a mission first (Setup)."); return; }
      const w = wishlist.find((x) => x.id === wid);
      setWishlist((ws) => ws.filter((x) => x.id !== wid));
      setGoals((gs) => [...gs, { id: uid(), name: w.name, cost: w.cost, saved: 0 }]);
      ping(`${w.name} promoted — the 5% trickle feeds it now 🚀`);
    },
    buy: (gid) => {
      const g = goals.find((x) => x.id === gid);
      const leftover = g.saved - g.cost;
      setGoals((gs) => {
        const rest = gs.filter((x) => x.id !== gid);
        if (leftover > 0 && rest.length > 0) rest[0] = { ...rest[0], saved: rest[0].saved + leftover };
        return rest;
      });
      ping("Bought guilt-free — past you already paid for it 🎉");
    },
  };

  const retire = (gid) => {
    setGoals((gs) => {
      const g = gs.find((x) => x.id === gid);
      const rest = gs.filter((x) => x.id !== gid);
      if (rest.length > 0 && g.saved > 0) { rest[0] = { ...rest[0], saved: rest[0].saved + g.saved }; ping(`${g.name} retired — ${fmt(g.saved)} moved to ${rest[0].name}.`); }
      else if (g.saved > 0) { setInvest((v) => v + g.saved); ping(`${g.name} retired — ${fmt(g.saved)} joined investments.`); }
      else ping(`${g.name} retired. Slot open.`);
      return rest;
    });
  };

  const css = `
    @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600;700&display=swap');
    * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
    @keyframes breathe { 0%,100%{transform:scale(1)} 50%{transform:scale(1.012)} }
    @keyframes rise { from{opacity:0; transform:translateY(14px)} to{opacity:1; transform:none} }
    @keyframes sheetUp { from{transform:translateY(100%)} to{transform:none} }
    @keyframes drift { from{transform:translateY(0)} to{transform:translateY(-120px)} }
    @media (prefers-reduced-motion: reduce) { .anim, .stars { animation: none !important; } }
    button { font-family: inherit; cursor: pointer; border: none; }
    input { font-family: inherit; }
    input::placeholder { color: #445062; }
    input:focus, button:focus-visible { outline: 2px solid ${T.accent}88; outline-offset: 2px; }
    .press { transition: transform .12s ease, filter .12s ease; }
    .press:active { transform: scale(.97); filter: brightness(1.15); }
    .card { transition: border-color .2s; }
  `;

  const stars = Array.from({ length: 42 }, (_, i) =>
    `${(i * 137.5) % 100}vw ${(i * 61.8) % 130}vh 0 ${i % 3 === 0 ? "1.2px" : "0.6px"} rgba(255,255,255,${i % 4 === 0 ? 0.5 : 0.22})`
  ).join(",");

  return (
    <div style={{ minHeight: "100vh", background: `radial-gradient(1200px 600px at 50% -200px, #10202E 0%, ${T.bg} 55%)`, fontFamily: "'Space Grotesk', system-ui, sans-serif", color: T.text, display: "flex", justifyContent: "center", overflow: "hidden", position: "relative" }}>
      <style>{css}</style>
      <div className="stars" style={{ position: "fixed", top: 0, left: 0, width: 2, height: 2, borderRadius: "50%", boxShadow: stars, animation: "drift 120s linear infinite alternate", pointerEvents: "none" }} />
      <div style={{ width: "100%", maxWidth: 430, padding: "18px 18px 104px", position: "relative" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: 17, letterSpacing: 1 }}>🛸 POCKET SALARY</div>
          <Tag color={T.accent}>PROTOTYPE</Tag>
        </div>

        {tab === "home" && (
          <Today weekly={weekly} paidThisWeek={paidThisWeek} runwayWeeks={runwayWeeks} refillMode={refillMode}
            ef={ef} efTarget={efTarget} titheDue={titheDue} streakOn={streakOn} streakOf={streakOf} passes={passes}
            openIncome={() => setSheet("income")} onDip={() => setSheet("recover")} goTab={() => setTab("payday")} />
        )}
        {tab === "payday" && (
          <Payday weekly={weekly} salary={salary} salaryTarget={salaryTarget} refillMode={refillMode}
            paidThisWeek={paidThisWeek} nextWeekDebt={nextWeekDebt} repay={repay} titheDue={titheDue}
            onPay={runPayday} onTithe={() => { setTitheDue(0); ping("Given 🙏 first fruits, first."); }} />
        )}
        {tab === "bigstuff" && (
          <BigStuff goals={goals} wishlist={wishlist} promote={promote}
            removeWish={(id) => setWishlist((ws) => ws.filter((x) => x.id !== id))}
            openWish={() => setSheet("wish")} />
        )}
        {tab === "settings" && (
          <Setup weekly={weekly} setWeekly={setWeekly} tithePct={tithePct} setTithePct={setTithePct}
            bigPct={bigPct} setBigPct={setBigPct} salaryTarget={salaryTarget} setSalaryTarget={setSalaryTarget}
            efTarget={efTarget} invest={invest} ef={ef} goals={goals} retire={retire} sample={sample} />
        )}

        <nav style={{ position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)", width: "100%", maxWidth: 430, background: "#0A0D12E8", backdropFilter: "blur(12px)", borderTop: `1px solid ${T.line}`, display: "flex", padding: "10px 8px 14px", zIndex: 40 }}>
          {[
            { id: "home", label: "TODAY", icon: "◉" },
            { id: "payday", label: "PAYDAY", icon: "☀" },
            { id: "bigstuff", label: "PAYLOAD", icon: "🚀" },
            { id: "settings", label: "RULES", icon: "⚙" },
          ].map((t) => (
            <button key={t.id} className="press" onClick={() => setTab(t.id)}
              style={{ flex: 1, background: "none", padding: "8px 0", color: tab === t.id ? T.accent : T.soft, fontWeight: 700, fontSize: 10, letterSpacing: 2, fontFamily: "'JetBrains Mono',monospace" }}>
              <div style={{ fontSize: 18, lineHeight: 1.3, filter: tab === t.id ? `drop-shadow(0 0 6px ${T.accent})` : "none" }}>{t.icon}</div>
              {t.label}
            </button>
          ))}
        </nav>

        {sheet === "income" && <IncomeSheet sample={sample} onLog={logIncome} onClose={() => setSheet(null)} />}
        {sheet === "wish" && <WishSheet onAdd={(name, cost) => { setWishlist((ws) => [...ws, { id: uid(), name, cost }]); setSheet(null); ping("Captured — decide later, never overnight ✍️"); }} onClose={() => setSheet(null)} />}
        {sheet === "recover" && <RecoverSheet over={over} setOver={setOver} weekly={weekly} nextWeekDebt={nextWeekDebt} passes={passes} onPick={recover} onClose={() => setSheet(null)} />}

        {toast && (
          <div className="anim" style={{ position: "fixed", bottom: 96, left: "50%", transform: "translateX(-50%)", background: T.panel2, border: `1px solid ${T.accent}44`, color: T.text, padding: "12px 18px", borderRadius: 14, fontWeight: 600, fontSize: 13.5, maxWidth: 390, width: "calc(100% - 40px)", textAlign: "center", zIndex: 60, animation: "rise .25s ease", boxShadow: T.glowA }}>
            {toast}
          </div>
        )}
      </div>
    </div>
  );
}
