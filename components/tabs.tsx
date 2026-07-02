"use client";

import { useState } from "react";
import { fmt } from "@/lib/constitution";
import type { AppState, Goal, SplitParts, Wish } from "@/lib/types";
import { T, FONT, inputBase, CountUp, Label, Card, Btn, Row, Bar, HoldButton } from "./ui";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/* ----- Today ----- */
export function Today({
  weekly, paidThisWeek, runwayWeeks, refillMode, ef, efTarget, titheDue,
  streakOn, streakOf, passes, openIncome, onDip, goTab,
}: {
  weekly: number; paidThisWeek: boolean; runwayWeeks: number; refillMode: boolean;
  ef: number; efTarget: number; titheDue: number; streakOn: number; streakOf: number;
  passes: number; openIncome: () => void; onDip: () => void; goTab: () => void;
}) {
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
        <div style={{ fontSize: 13, color: T.soft, fontWeight: 600 }}>Paid on time {streakOn} of {streakOf} {streakOf === 1 ? "week" : "weeks"} · {passes} {passes === 1 ? "pass" : "passes"} left</div>
        <button onClick={onDip} style={{ background: "none", color: T.faint, fontWeight: 600, fontSize: 13, marginTop: 8, fontFamily: FONT }}>
          Went over this week? <span style={{ color: T.soft, textDecoration: "underline" }}>Fix it</span>
        </button>
      </div>
    </div>
  );
}

/* ----- Payday ----- */
export function Payday({
  weekly, salary, salaryTarget, paydayWeekday, paidThisWeek, nextWeekDebt, repay, titheDue, onPay, onTithe,
}: {
  weekly: number; salary: number; salaryTarget: number; paydayWeekday: number; paidThisWeek: boolean;
  nextWeekDebt: number; repay: AppState["repay"]; titheDue: number; onPay: () => void; onTithe: () => void;
}) {
  const pay = Math.max(0, weekly - nextWeekDebt - (repay.weeksLeft > 0 ? repay.perWeek : 0));
  const fromEF = salary < pay;
  return (
    <div className="anim" style={{ animation: "rise .4s ease" }}>
      <div style={{ padding: "28px 0 8px" }}>
        <h2 style={{ fontSize: 32, fontWeight: 800, margin: 0, letterSpacing: -0.8 }}>{WEEKDAYS[paydayWeekday]}</h2>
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
        {fromEF && <div style={{ fontSize: 13, color: T.amber, fontWeight: 600, paddingTop: 12 }}>Dry spell. Same {fmt(weekly)}, same {WEEKDAYS[paydayWeekday]} — nothing about your life changes. Next earnings rebuild the net first.</div>}
      </Card>

      {paidThisWeek
        ? <Btn kind="ghost">Paid this week — see you {WEEKDAYS[paydayWeekday]}</Btn>
        : <HoldButton label={`Hold to pay yourself ${fmt(pay)}`} holdLabel="Sending…" onDone={onPay} />}
      <p style={{ textAlign: "center", fontSize: 13, color: T.faint, marginTop: 14 }}>
        Make the real transfer, confirm here. Then: no logging, no categories, no guilt.
      </p>
    </div>
  );
}

/* ----- Big stuff ----- */
export function Goals({
  goals, wishlist, promote, buy, removeWish, openWish,
}: {
  goals: Goal[]; wishlist: Wish[]; promote: (id: string) => void; buy: (id: string) => void;
  removeWish: (id: string) => void; openWish: () => void;
}) {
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
                <button className="press" onClick={() => buy(g.id)} style={{ marginTop: 12, width: "100%", padding: 14, borderRadius: 999, background: T.green, color: "#00230F", fontWeight: 700, fontFamily: FONT, fontSize: 15 }}>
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
            <button className="press" onClick={() => promote(w.id)}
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
export function Rules({
  state, setRule, setPaydayWeekday, efTarget, retire, sample,
}: {
  state: AppState;
  setRule: (key: "weekly" | "tithePct" | "bigPct" | "salaryTarget", value: number) => void;
  setPaydayWeekday: (d: number) => void;
  efTarget: number;
  retire: (id: string) => void;
  sample: (n: number) => SplitParts;
}) {
  const [amt, setAmt] = useState("1000");
  const parts = sample(parseFloat(amt) || 0);
  const { weekly, tithePct, bigPct, salaryTarget, paydayWeekday, ef, invest, goals } = state;

  const rows: { label: string; key: "weekly" | "tithePct" | "bigPct" | "salaryTarget"; val: number; hint: string }[] = [
    { label: "Weekly salary", key: "weekly", val: weekly, hint: "per week" },
    { label: "Tithe — first, always", key: "tithePct", val: tithePct, hint: "% of every earning" },
    { label: "Big stuff trickle", key: "bigPct", val: bigPct, hint: "% of every earning" },
    { label: "Salary balance target", key: "salaryTarget", val: salaryTarget, hint: "paydays ahead" },
  ];

  return (
    <div className="anim" style={{ animation: "rise .4s ease" }}>
      <div style={{ padding: "28px 0 8px" }}>
        <h2 style={{ fontSize: 32, fontWeight: 800, margin: 0, letterSpacing: -0.8 }}>Rules</h2>
        <p style={{ color: T.soft, fontSize: 15, marginTop: 6 }}>Decide once, calmly. The split runs itself forever.</p>
      </div>

      <Card style={{ marginBottom: 12 }}>
        {rows.map((r) => (
          <div key={r.label} style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 0", borderBottom: `1px solid ${T.line}` }}>
            <div style={{ flex: 1 }}><div style={{ fontWeight: 600, fontSize: 15 }}>{r.label}</div><div style={{ fontSize: 12.5, color: T.faint, marginTop: 2 }}>{r.hint}</div></div>
            <input inputMode="decimal" defaultValue={r.val} key={`${r.key}-${r.val}`}
              onBlur={(e) => setRule(r.key, parseFloat(e.target.value) || 0)}
              style={{ ...inputBase, width: 96, textAlign: "right", fontSize: 17, padding: "11px 14px" }} />
          </div>
        ))}
        <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 0", borderBottom: `1px solid ${T.line}` }}>
          <div style={{ flex: 1 }}><div style={{ fontWeight: 600, fontSize: 15 }}>Payday</div><div style={{ fontSize: 12.5, color: T.faint, marginTop: 2 }}>your weekly ritual day</div></div>
          <select value={paydayWeekday} onChange={(e) => setPaydayWeekday(parseInt(e.target.value, 10))}
            style={{ ...inputBase, fontSize: 15, padding: "11px 14px", appearance: "none" }}>
            {WEEKDAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}
          </select>
        </div>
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
        <div style={{ fontSize: 13, color: T.faint, marginTop: 12 }}>No withdraw button. On purpose. The app physically can&apos;t raid these.</div>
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
