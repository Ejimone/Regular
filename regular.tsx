import { useState, useEffect, useRef } from "react";

/* ----- REGULAR -----
   A regular salary from irregular income.
   Aesthetic: Cash App × Tesla — near-black, one confident money-green,
   native iOS type (SF Pro via system stack), pill buttons, hairline borders.
   Quiet, premium, zero clutter. Interactions kept: count-up numbers,
   hold-to-confirm payday, staggered split rows, press physics.
*/
const T = {
  bg: "#0A0A0B", panel: "#141416", panel2: "#1C1C1F", line: "#26262A",
  text: "#FFFFFF", soft: "#96969E", faint: "#5B5B63",
  green: "#00D65C", greenDeep: "#00B84E",
  amber: "#F5A623",
};
const FONT = "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text', 'Segoe UI', Roboto, sans-serif";

const fmt = (n) => "$" + (Math.abs(n) >= 1000 ? Math.round(n).toLocaleString() : n.toLocaleString(undefined, { maximumFractionDigits: 2 }));
const uid = () => Math.random().toString(36).slice(2, 9);

function CountUp({ value, style }) {
  const [disp, setDisp] = useState(value);
  const prev = useRef(value);
  useEffect(() => {
    const from = prev.current, to = value;
    prev.current = value;
    if (from === to) return;
    const t0 = performance.now(), dur = 600;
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
  return <span style={style}>{fmt(disp)}</span>;
}

const Label = ({ children, color = T.faint }) => (
  <div style={{ fontSize: 12, fontWeight: 600, letterSpacing: 0.4, color }}>{children}</div>
);

const Card = ({ children, style }) => (
  <div style={{ background: T.panel, borderRadius: 24, padding: 20, border: `1px solid ${T.line}`, ...style }}>{children}</div>
);

const Btn = ({ children, onClick, kind = "green", style }) => (
  <button className="press" onClick={onClick} style={{
    width: "100%", padding: "17px 20px", borderRadius: 999, fontSize: 16, fontWeight: 700, fontFamily: FONT,
    background: kind === "green" ? T.green : kind === "ghost" ? "transparent" : T.panel2,
    color: kind === "green" ? "#00230F" : T.text,
    border: kind === "ghost" ? `1px solid ${T.line}` : "none", ...style,
  }}>{children}</button>
);

const Row = ({ k, v, warn, good, big, delay }) => (
  <div className="anim" style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: "10px 0", borderBottom: `1px solid ${T.line}`, animation: delay != null ? `rise .4s ${delay}ms both` : "none" }}>
    <span style={{ fontSize: 14, fontWeight: 500, color: warn ? T.amber : good ? T.green : T.soft }}>{k}</span>
    <span style={{ fontWeight: 700, fontSize: big ? 22 : 15, color: warn ? T.amber : good ? T.green : T.text, fontVariantNumeric: "tabular-nums" }}>{v}</span>
  </div>
);

const Bar = ({ pct, color = T.green }) => (
  <div style={{ height: 6, background: T.panel2, borderRadius: 99, marginTop: 10, overflow: "hidden" }}>
    <div style={{ width: `${Math.min(100, pct)}%`, height: "100%", background: color, borderRadius: 99, transition: "width .6s cubic-bezier(.2,.8,.2,1)" }} />
  </div>
);

function HoldButton({ label, holdLabel, onDone }) {
  const [p, setP] = useState(0);
  const timer = useRef(null);
  const start = () => {
    const t0 = performance.now();
    timer.current = setInterval(() => {
      const pct = Math.min(100, ((performance.now() - t0) / 850) * 100);
      setP(pct);
      if (pct >= 100) { clearInterval(timer.current); setP(0); onDone(); }
    }, 16);
  };
  const stop = () => { clearInterval(timer.current); setP(0); };
  return (
    <button className="press" onPointerDown={start} onPointerUp={stop} onPointerLeave={stop}
      style={{ width: "100%", padding: 18, borderRadius: 999, position: "relative", overflow: "hidden", background: T.panel2, border: `1px solid ${T.green}44`, color: T.text, fontFamily: FONT, fontWeight: 700, fontSize: 16 }}>
      <div style={{ position: "absolute", inset: 0, width: `${p}%`, background: T.green, transition: p === 0 ? "width .3s" : "none" }} />
      <span style={{ position: "relative", color: p > 45 ? "#00230F" : T.text }}>{p > 0 ? holdLabel : label}</span>
    </button>
  );
}

/* ----- split engine (the constitution) ----- */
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
  <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "#000000B3", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 50 }}>
    <div onClick={(e) => e.stopPropagation()} className="anim" style={{ background: T.panel, width: "100%", maxWidth: 430, maxHeight: "88vh", overflowY: "auto", borderRadius: "28px 28px 0 0", padding: "20px 22px 32px", animation: "sheetUp .3s cubic-bezier(.2,.8,.2,1)" }}>
      <div style={{ width: 40, height: 4, background: T.line, borderRadius: 99, margin: "0 auto 18px" }} />
      <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 14 }}>{title}</div>
      {children}
    </div>
  </div>
);

const inputBase = {
  fontFamily: FONT, fontWeight: 700, borderRadius: 16,
  border: `1px solid ${T.line}`, background: T.panel2, color: T.text,
  fontVariantNumeric: "tabular-nums",
};

/* ----- Today ----- */
function Today({ weekly, paidThisWeek, runwayWeeks, refillMode, ef, efTarget, titheDue, streakOn, streakOf, passes, openIncome, onDip, goTab }) {
  return (
    <div className="anim" style={{ animation: "rise .4s ease" }}>
      <div style={{ textAlign: "center", padding: "52px 0 26px" }}>
        <Label color={T.soft}>{paidThisWeek ? "This week" : "Payday is ready"}</Label>
        <div style={{ fontWeight: 800, lineHeight: 1, fontSize: 84, letterSpacing: -3, margin: "12px 0 10px", color: paidThisWeek ? T.text : T.green, fontVariantNumeric: "tabular-nums" }}>
          {paidThisWeek ? "Paid" : <CountUp value={weekly} />}
        </div>
        <div style={{ fontSize: 15, color: T.soft, fontWeight: 500 }}>
          {paidThisWeek ? `${fmt(weekly)} is yours. Spend it, don't log it.` : "Hold to send on the Payday tab"}
        </div>
      </div>

      {refillMode && (
        <Card style={{ border: `1px solid ${T.amber}44`, marginBottom: 12, padding: "16px 18px" }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: T.amber }}>Rebuilding your safety net</div>
          <div style={{ fontSize: 13, color: T.soft, marginTop: 4 }}>After tithe, everything refills the fund. Back to normal at {fmt(efTarget)}.</div>
          <Bar pct={(ef / efTarget) * 100} color={T.amber} />
        </Card>
      )}

      {titheDue > 0.5 && (
        <Card style={{ marginBottom: 12, padding: "16px 18px", display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ flex: 1 }}>
            <Label>Tithe set aside</Label>
            <div style={{ fontWeight: 700, fontSize: 20, marginTop: 2, fontVariantNumeric: "tabular-nums" }}><CountUp value={titheDue} /></div>
          </div>
          <button className="press" onClick={goTab} style={{ padding: "11px 20px", borderRadius: 999, background: T.panel2, color: T.text, fontWeight: 700, fontSize: 14, fontFamily: FONT, border: `1px solid ${T.line}` }}>Give</button>
        </Card>
      )}

      <div style={{ display: "flex", gap: 12 }}>
        <Card style={{ flex: 1, padding: 18 }}>
          <Label>Runway</Label>
          <div style={{ fontSize: 30, fontWeight: 800, margin: "8px 0 2px", letterSpacing: -0.5 }}>{runwayWeeks} <span style={{ fontSize: 15, color: T.soft, fontWeight: 600 }}>wks</span></div>
          <div style={{ fontSize: 12, color: T.faint }}>life keeps going, income or not</div>
        </Card>
        <Card style={{ flex: 1, padding: 18 }}>
          <Label>Safety net</Label>
          <div style={{ fontSize: 30, fontWeight: 800, margin: "8px 0 2px", letterSpacing: -0.5, color: ef >= efTarget ? T.green : T.text }}>{Math.round((ef / efTarget) * 100)}%</div>
          <Bar pct={(ef / efTarget) * 100} />
        </Card>
      </div>

      <div style={{ marginTop: 20 }}>
        <Btn onClick={openIncome}>I earned money</Btn>
      </div>

      <div style={{ textAlign: "center", marginTop: 20 }}>
        <div style={{ fontSize: 13, color: T.soft, fontWeight: 600 }}>Paid on time {streakOn} of {streakOf} weeks · {passes} {passes === 1 ? "pass" : "passes"} left</div>
        <button onClick={onDip} style={{ background: "none", color: T.faint, fontWeight: 600, fontSize: 13, marginTop: 8, fontFamily: FONT }}>
          Went over this week? <span style={{ color: T.soft, textDecoration: "underline" }}>Fix it</span>
        </button>
      </div>
    </div>
  );
}

/* ----- Payday ----- */
function Payday({ weekly, salary, salaryTarget, paidThisWeek, nextWeekDebt, repay, titheDue, onPay, onTithe }) {
  const pay = Math.max(0, weekly - nextWeekDebt - (repay.weeksLeft > 0 ? repay.perWeek : 0));
  const fromEF = salary < pay;
  return (
    <div className="anim" style={{ animation: "rise .4s ease" }}>
      <div style={{ padding: "28px 0 8px" }}>
        <h2 style={{ fontSize: 32, fontWeight: 800, margin: 0, letterSpacing: -0.8 }}>Sunday</h2>
        <p style={{ color: T.soft, fontSize: 15, marginTop: 6 }}>Two steps. Then close the app and live your week.</p>
      </div>

      <Card style={{ marginBottom: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <Label>1 · Tithe first</Label>
            <div style={{ fontWeight: 700, fontSize: 22, marginTop: 4, fontVariantNumeric: "tabular-nums" }}>{titheDue > 0.5 ? <CountUp value={titheDue} /> : "All given"}</div>
          </div>
          {titheDue > 0.5 && <button className="press" onClick={onTithe} style={{ padding: "12px 22px", borderRadius: 999, background: T.panel2, border: `1px solid ${T.line}`, color: T.text, fontWeight: 700, fontFamily: FONT, fontSize: 14 }}>Mark given</button>}
        </div>
      </Card>

      <Card style={{ marginBottom: 16 }}>
        <Label>2 · Pay yourself</Label>
        <div style={{ height: 8 }} />
        <Row k="This week's salary" v={fmt(pay)} big />
        {nextWeekDebt > 0 && <Row k="Went over last week" v={`−${fmt(nextWeekDebt)}`} warn />}
        {repay.weeksLeft > 0 && <Row k={`Repay plan · ${repay.weeksLeft} wks left`} v={`−${fmt(repay.perWeek)}`} warn />}
        <Row k="Source" v={fromEF ? "Safety net" : "Salary balance"} warn={fromEF} />
        <Row k="Salary balance after" v={fromEF ? fmt(0) : `${fmt(salary - pay)} / ${fmt(salaryTarget)}`} />
        {fromEF && <div style={{ fontSize: 13, color: T.amber, fontWeight: 600, paddingTop: 12 }}>Dry spell. Same {fmt(weekly)}, same Sunday — nothing about your life changes. Next earnings rebuild the net first.</div>}
      </Card>

      {paidThisWeek
        ? <Btn kind="ghost" onClick={() => {}}>Paid this week — see you Sunday</Btn>
        : <HoldButton label={`Hold to pay yourself ${fmt(pay)}`} holdLabel="Sending…" onDone={onPay} />}
      <p style={{ textAlign: "center", fontSize: 13, color: T.faint, marginTop: 14 }}>
        Make the real transfer, confirm here. Then: no logging, no categories, no guilt.
      </p>
    </div>
  );
}

/* ----- Goals ----- */
function Goals({ goals, wishlist, promote, removeWish, openWish }) {
  return (
    <div className="anim" style={{ animation: "rise .4s ease" }}>
      <div style={{ padding: "28px 0 8px" }}>
        <h2 style={{ fontSize: 32, fontWeight: 800, margin: 0, letterSpacing: -0.8 }}>Big stuff</h2>
        <p style={{ color: T.soft, fontSize: 15, marginTop: 6 }}>Fed by the 5% trickle. Work well, want well.</p>
      </div>

      <Card style={{ marginBottom: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
          <Label>Saving toward</Label>
          <Label color={goals.length >= 3 ? T.amber : T.faint}>{goals.length} of 3</Label>
        </div>
        {goals.length === 0 && <div style={{ fontSize: 14, color: T.soft, padding: "8px 0" }}>Nothing yet. Promote a want from the wishlist.</div>}
        {goals.map((g) => {
          const funded = g.saved >= g.cost;
          return (
            <div key={g.id} style={{ padding: "14px 0", borderBottom: `1px solid ${T.line}` }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ fontWeight: 700, fontSize: 16 }}>{g.name}</span>
                <span style={{ fontWeight: 700, fontSize: 16, color: funded ? T.green : T.text, fontVariantNumeric: "tabular-nums" }}>
                  <CountUp value={g.saved} /> <span style={{ color: T.faint, fontWeight: 500 }}>/ {fmt(g.cost)}</span>
                </span>
              </div>
              {!funded && <Bar pct={(g.saved / g.cost) * 100} />}
              {funded && (
                <button className="press" onClick={() => promote.buy(g.id)} style={{ marginTop: 12, width: "100%", padding: 14, borderRadius: 999, background: T.green, color: "#00230F", fontWeight: 700, fontFamily: FONT, fontSize: 15 }}>
                  Fully funded — buy it guilt-free
                </button>
              )}
            </div>
          );
        })}
      </Card>

      <Card>
        <Label>Wishlist — captured, not committed</Label>
        <div style={{ height: 8 }} />
        {wishlist.length === 0 && <div style={{ fontSize: 14, color: T.soft, padding: "4px 0 12px" }}>Empty. Want something big? Park it here instead of buying it tonight.</div>}
        {wishlist.map((w) => (
          <div key={w.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 0", borderBottom: `1px solid ${T.line}` }}>
            <div style={{ flex: 1, fontWeight: 600, fontSize: 15 }}>{w.name}<span style={{ color: T.faint, fontWeight: 500 }}> · {fmt(w.cost)}</span></div>
            <button className="press" onClick={() => promote.up(w.id)}
              style={{ padding: "9px 16px", borderRadius: 999, background: goals.length < 3 ? `${T.green}1A` : T.panel2, color: goals.length < 3 ? T.green : T.faint, fontWeight: 700, fontSize: 13, fontFamily: FONT, border: `1px solid ${goals.length < 3 ? T.green + "44" : T.line}` }}>
              {goals.length < 3 ? "Promote" : "Full"}
            </button>
            <button onClick={() => removeWish(w.id)} style={{ background: "none", color: T.faint, fontSize: 15, padding: 4 }} aria-label={`Remove ${w.name}`}>✕</button>
          </div>
        ))}
        <div style={{ marginTop: 16 }}>
          <Btn kind="ghost" onClick={openWish}>Capture a want</Btn>
        </div>
        {goals.length >= 3 && <div style={{ fontSize: 12.5, color: T.amber, fontWeight: 600, marginTop: 10 }}>All 3 slots full. Retire one in Rules — its savings transfer, nothing is lost.</div>}
      </Card>
    </div>
  );
}

/* ----- Rules ----- */
function Rules({ weekly, setWeekly, tithePct, setTithePct, bigPct, setBigPct, salaryTarget, setSalaryTarget, efTarget, invest, ef, goals, retire, sample }) {
  const [amt, setAmt] = useState("1000");
  const parts = sample(parseFloat(amt) || 0);
  return (
    <div className="anim" style={{ animation: "rise .4s ease" }}>
      <div style={{ padding: "28px 0 8px" }}>
        <h2 style={{ fontSize: 32, fontWeight: 800, margin: 0, letterSpacing: -0.8 }}>Rules</h2>
        <p style={{ color: T.soft, fontSize: 15, marginTop: 6 }}>Decide once, calmly. The split runs itself forever.</p>
      </div>

      <Card style={{ marginBottom: 12 }}>
        {[
          { label: "Weekly salary", val: weekly, set: setWeekly, hint: "per week" },
          { label: "Tithe — first, always", val: tithePct, set: setTithePct, hint: "% of every earning" },
          { label: "Big stuff trickle", val: bigPct, set: setBigPct, hint: "% of every earning" },
          { label: "Salary balance target", val: salaryTarget, set: setSalaryTarget, hint: "paydays ahead" },
        ].map((r) => (
          <div key={r.label} style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 0", borderBottom: `1px solid ${T.line}` }}>
            <div style={{ flex: 1 }}><div style={{ fontWeight: 600, fontSize: 15 }}>{r.label}</div><div style={{ fontSize: 12.5, color: T.faint, marginTop: 2 }}>{r.hint}</div></div>
            <input inputMode="decimal" value={r.val} onChange={(e) => r.set(parseFloat(e.target.value) || 0)}
              style={{ ...inputBase, width: 96, textAlign: "right", fontSize: 17, padding: "11px 14px" }} />
          </div>
        ))}
        <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 0" }}>
          <div style={{ flex: 1 }}><div style={{ fontWeight: 600, fontSize: 15 }}>Safety net cap</div><div style={{ fontSize: 12.5, color: T.faint, marginTop: 2 }}>auto: 52 × weekly = 12 months</div></div>
          <div style={{ fontWeight: 700, fontSize: 17, fontVariantNumeric: "tabular-nums" }}>{fmt(efTarget)}</div>
        </div>
      </Card>

      <Card style={{ marginBottom: 12 }}>
        <Label>If I earn…</Label>
        <input inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value.replace(/[^0-9.]/g, ""))}
          style={{ ...inputBase, width: "100%", fontSize: 26, textAlign: "center", padding: 12, margin: "12px 0 6px" }} />
        <Row k="Tithe" v={fmt(parts.tithe)} />
        {parts.salary > 0 && <Row k="Salary balance" v={fmt(parts.salary)} />}
        {parts.bigstuff > 0 && <Row k="Big stuff" v={fmt(parts.bigstuff)} />}
        {parts.ef > 0 && <Row k="Safety net" v={fmt(parts.ef)} good />}
        {parts.invest > 0 && <Row k="Investments" v={fmt(parts.invest)} good />}
      </Card>

      <Card style={{ marginBottom: 12 }}>
        <Label>One-way vaults</Label>
        <div style={{ height: 8 }} />
        <Row k="Safety net" v={<CountUp value={ef} />} />
        <Row k="Investments" v={<CountUp value={invest} />} />
        <div style={{ fontSize: 13, color: T.faint, marginTop: 12 }}>No withdraw button. On purpose. The app physically can't raid these.</div>
      </Card>

      <Card>
        <Label>Goals ({goals.length} of 3)</Label>
        <div style={{ height: 8 }} />
        {goals.length === 0 && <div style={{ fontSize: 14, color: T.soft }}>None active.</div>}
        {goals.map((g) => (
          <div key={g.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: `1px solid ${T.line}` }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600, fontSize: 15 }}>{g.name}</div>
              <div style={{ fontSize: 13, color: T.faint, fontVariantNumeric: "tabular-nums" }}>{fmt(g.saved)} / {fmt(g.cost)}</div>
            </div>
            <button className="press" onClick={() => retire(g.id)} style={{ padding: "9px 16px", borderRadius: 999, background: T.panel2, color: T.soft, fontWeight: 700, fontSize: 13, fontFamily: FONT, border: `1px solid ${T.line}` }}>
              Retire
            </button>
          </div>
        ))}
        <div style={{ fontSize: 12.5, color: T.faint, marginTop: 10 }}>Retiring moves its savings to your next goal — nothing is lost, only redirected.</div>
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
    { k: "Tithe — first, always", v: parts.tithe, show: n > 0 },
    { k: "Salary balance", v: parts.salary, show: parts.salary > 0 },
    { k: "Big stuff", v: parts.bigstuff, show: parts.bigstuff > 0 },
    { k: "Safety net", v: parts.ef, show: parts.ef > 0, good: true },
    { k: "Investments", v: parts.invest, show: parts.invest > 0, good: true },
  ].filter((r) => r.show);
  return (
    <Sheet title="I earned money" onClose={onClose}>
      <input autoFocus inputMode="decimal" placeholder="$0" value={amt}
        onChange={(e) => setAmt(e.target.value.replace(/[^0-9.]/g, ""))}
        style={{ ...inputBase, width: "100%", fontSize: 46, textAlign: "center", padding: 14, borderRadius: 20, color: T.green, marginBottom: 12, border: "none", background: "transparent" }} />
      {n > 0 && (
        <div key={Math.floor(n)} style={{ background: T.panel2, borderRadius: 18, padding: "4px 16px", marginBottom: 16 }}>
          {rows.map((r, i) => <Row key={r.k} k={r.k} v={fmt(r.v)} good={r.good} delay={i * 60} />)}
        </div>
      )}
      <Btn onClick={() => n > 0 && onLog(n)}>Confirm split</Btn>
      <p style={{ fontSize: 13, color: T.faint, textAlign: "center", marginTop: 12 }}>
        Every earning, same rules. $50 or $5,000 — zero decisions.
      </p>
    </Sheet>
  );
}

function WishSheet({ onAdd, onClose }) {
  const [name, setName] = useState("");
  const [cost, setCost] = useState("");
  return (
    <Sheet title="Capture a want" onClose={onClose}>
      <input autoFocus placeholder="What is it?" value={name} onChange={(e) => setName(e.target.value)}
        style={{ ...inputBase, width: "100%", padding: 15, fontSize: 16, fontWeight: 600, marginBottom: 12 }} />
      <input inputMode="decimal" placeholder="What does it cost?" value={cost}
        onChange={(e) => setCost(e.target.value.replace(/[^0-9.]/g, ""))}
        style={{ ...inputBase, width: "100%", fontSize: 26, textAlign: "center", padding: 13, marginBottom: 14 }} />
      <Btn kind="ghost" onClick={() => name && parseFloat(cost) > 0 && onAdd(name, parseFloat(cost))}>Save it — no commitment tonight</Btn>
      <p style={{ fontSize: 13, color: T.faint, textAlign: "center", marginTop: 12 }}>
        Captured wants become plans. Suppressed wants become impulse buys.
      </p>
    </Sheet>
  );
}

function RecoverSheet({ over, setOver, weekly, nextWeekDebt, passes, onPick, onClose }) {
  return (
    <Sheet title="No big deal — pick your move" onClose={onClose}>
      <p style={{ fontSize: 14, color: T.soft, marginTop: -4, marginBottom: 10 }}>How much did you go over?</p>
      <input autoFocus inputMode="decimal" placeholder="$0" value={over}
        onChange={(e) => setOver(e.target.value.replace(/[^0-9.]/g, ""))}
        style={{ ...inputBase, width: "100%", fontSize: 34, textAlign: "center", padding: 12, marginBottom: 16 }} />
      {parseFloat(over) > 0 && (
        <div style={{ display: "grid", gap: 10 }}>
          <Btn kind="ghost" onClick={() => onPick("borrow")}>Borrow from next week · payday {fmt(Math.max(0, weekly - nextWeekDebt - parseFloat(over)))}</Btn>
          <Btn kind="ghost" onClick={() => onPick("spread")}>Spread it · {fmt(Math.ceil(parseFloat(over) / 4))}/wk lighter × 4 weeks</Btn>
          <Btn kind="ghost" onClick={() => passes > 0 && onPick("pass")} style={{ opacity: passes > 0 ? 1 : 0.4, borderColor: `${T.amber}55`, color: T.amber }}>
            Use a pass ({passes} left) — forgiven
          </Btn>
        </div>
      )}
      <p style={{ fontSize: 13, color: T.faint, textAlign: "center", marginTop: 14 }}>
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
    { id: "g1", name: "New phone", cost: 900, saved: 310 },
    { id: "g2", name: "MacBook", cost: 2400, saved: 540 },
  ]);
  const [wishlist, setWishlist] = useState([{ id: "wl1", name: "Headphones", cost: 250 }]);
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
      ? `${fmt(n)} in — ${fmt(p.ef)} rebuilt your safety net`
      : `${fmt(n)} in — split done, zero decisions`);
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
    ping(`You're paid. ${streakOn + 1} weeks running — spend it freely.`);
    setTimeout(() => setPaidThisWeek(false), 20000); // demo: next Sunday arrives fast
  };

  const recover = (mode) => {
    const o = parseFloat(over) || 0;
    if (o <= 0) return;
    if (mode === "borrow") { setNextWeekDebt((d) => d + o); ping("Handled — auto-deducted next Sunday."); }
    if (mode === "spread") { setRepay((r) => ({ perWeek: r.perWeek + Math.ceil(o / 4), weeksLeft: 4 })); ping(`On a plan: ${fmt(Math.ceil(o / 4))}/wk lighter for 4 weeks.`); }
    if (mode === "pass") { setPasses((p) => p - 1); ping("Pass used. Zero judgment."); }
    setOver(""); setSheet(null);
  };

  const promote = {
    up: (wid) => {
      if (goals.length >= 3) { ping("All 3 slots full — retire a goal first."); return; }
      const w = wishlist.find((x) => x.id === wid);
      setWishlist((ws) => ws.filter((x) => x.id !== wid));
      setGoals((gs) => [...gs, { id: uid(), name: w.name, cost: w.cost, saved: 0 }]);
      ping(`${w.name} promoted — the 5% feeds it now.`);
    },
    buy: (gid) => {
      const g = goals.find((x) => x.id === gid);
      const leftover = g.saved - g.cost;
      setGoals((gs) => {
        const rest = gs.filter((x) => x.id !== gid);
        if (leftover > 0 && rest.length > 0) rest[0] = { ...rest[0], saved: rest[0].saved + leftover };
        return rest;
      });
      ping("Bought guilt-free — past you already paid for it.");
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
    * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
    @keyframes rise { from{opacity:0; transform:translateY(12px)} to{opacity:1; transform:none} }
    @keyframes sheetUp { from{transform:translateY(100%)} to{transform:none} }
    @media (prefers-reduced-motion: reduce) { .anim { animation: none !important; } }
    button { font-family: inherit; cursor: pointer; border: none; }
    input { font-family: inherit; }
    input::placeholder { color: #45454D; }
    input:focus, button:focus-visible { outline: 2px solid ${T.green}66; outline-offset: 2px; }
    .press { transition: transform .12s ease, opacity .12s ease; }
    .press:active { transform: scale(.965); opacity: .9; }
  `;

  return (
    <div style={{ minHeight: "100vh", background: T.bg, fontFamily: FONT, color: T.text, display: "flex", justifyContent: "center" }}>
      <style>{css}</style>
      <div style={{ width: "100%", maxWidth: 430, padding: "20px 20px 104px", position: "relative" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ fontWeight: 800, fontSize: 19, letterSpacing: -0.4 }}>Regular</div>
          <div style={{ fontSize: 12, fontWeight: 600, color: T.faint, border: `1px solid ${T.line}`, padding: "5px 12px", borderRadius: 999 }}>prototype</div>
        </div>

        {tab === "home" && (
          <Today weekly={weekly} paidThisWeek={paidThisWeek} runwayWeeks={runwayWeeks} refillMode={refillMode}
            ef={ef} efTarget={efTarget} titheDue={titheDue} streakOn={streakOn} streakOf={streakOf} passes={passes}
            openIncome={() => setSheet("income")} onDip={() => setSheet("recover")} goTab={() => setTab("payday")} />
        )}
        {tab === "payday" && (
          <Payday weekly={weekly} salary={salary} salaryTarget={salaryTarget}
            paidThisWeek={paidThisWeek} nextWeekDebt={nextWeekDebt} repay={repay} titheDue={titheDue}
            onPay={runPayday} onTithe={() => { setTitheDue(0); ping("Given. First fruits, first."); }} />
        )}
        {tab === "goals" && (
          <Goals goals={goals} wishlist={wishlist} promote={promote}
            removeWish={(id) => setWishlist((ws) => ws.filter((x) => x.id !== id))}
            openWish={() => setSheet("wish")} />
        )}
        {tab === "rules" && (
          <Rules weekly={weekly} setWeekly={setWeekly} tithePct={tithePct} setTithePct={setTithePct}
            bigPct={bigPct} setBigPct={setBigPct} salaryTarget={salaryTarget} setSalaryTarget={setSalaryTarget}
            efTarget={efTarget} invest={invest} ef={ef} goals={goals} retire={retire} sample={sample} />
        )}

        <nav style={{ position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)", width: "100%", maxWidth: 430, background: "#0A0A0BF0", backdropFilter: "blur(14px)", borderTop: `1px solid ${T.line}`, display: "flex", padding: "12px 8px 16px", zIndex: 40 }}>
          {[
            { id: "home", label: "Today" },
            { id: "payday", label: "Payday" },
            { id: "goals", label: "Big stuff" },
            { id: "rules", label: "Rules" },
          ].map((t) => (
            <button key={t.id} className="press" onClick={() => setTab(t.id)}
              style={{ flex: 1, background: "none", padding: "10px 0", color: tab === t.id ? T.text : T.faint, fontWeight: 700, fontSize: 13.5, fontFamily: FONT, position: "relative" }}>
              {t.label}
              {tab === t.id && <div style={{ position: "absolute", bottom: 2, left: "50%", transform: "translateX(-50%)", width: 4, height: 4, borderRadius: 99, background: T.green }} />}
            </button>
          ))}
        </nav>

        {sheet === "income" && <IncomeSheet sample={sample} onLog={logIncome} onClose={() => setSheet(null)} />}
        {sheet === "wish" && <WishSheet onAdd={(name, cost) => { setWishlist((ws) => [...ws, { id: uid(), name, cost }]); setSheet(null); ping("Captured — decide later, never overnight."); }} onClose={() => setSheet(null)} />}
        {sheet === "recover" && <RecoverSheet over={over} setOver={setOver} weekly={weekly} nextWeekDebt={nextWeekDebt} passes={passes} onPick={recover} onClose={() => setSheet(null)} />}

        {toast && (
          <div className="anim" style={{ position: "fixed", bottom: 98, left: "50%", transform: "translateX(-50%)", background: T.panel2, border: `1px solid ${T.line}`, color: T.text, padding: "13px 20px", borderRadius: 999, fontWeight: 600, fontSize: 14, maxWidth: 390, width: "calc(100% - 40px)", textAlign: "center", zIndex: 60, animation: "rise .25s ease" }}>
            {toast}
          </div>
        )}
      </div>
    </div>
  );
}
