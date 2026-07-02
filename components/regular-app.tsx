"use client";

import { useState } from "react";
import {
  computeSplit, efTargetOf, weekKey, quarterKey, weeksBetween,
  uid, fmt, PASSES_PER_QUARTER, STREAK_WINDOW,
} from "@/lib/constitution";
import { useRegularState } from "@/lib/store";
import { T } from "./ui";
import { Today, Payday, Goals, Rules } from "./tabs";
import { IncomeSheet, WishSheet, RecoverSheet } from "./sheets";

type Tab = "home" | "payday" | "goals" | "rules";
type SheetKind = "income" | "wish" | "recover" | null;

export default function RegularApp() {
  const { state, update } = useRegularState();
  const [tab, setTab] = useState<Tab>("home");
  const [sheet, setSheet] = useState<SheetKind>(null);
  const [toast, setToast] = useState<string | null>(null);

  if (!state) {
    return <div style={{ minHeight: "100vh", background: T.bg }} />;
  }

  const s = state;
  const now = new Date();
  const efTarget = efTargetOf(s.weekly);
  const thisWeek = weekKey(now, s.paydayWeekday);
  const thisQuarter = quarterKey(now);
  const paidThisWeek = s.paidWeeks.includes(thisWeek);
  const passes = Math.max(0, PASSES_PER_QUARTER - (s.passQuarter.key === thisQuarter ? s.passQuarter.used : 0));
  const streakOf = Math.max(1, Math.min(STREAK_WINDOW, weeksBetween(s.firstWeek, thisWeek) + 1));
  const streakOn = s.paidWeeks.filter((w) => {
    const d = weeksBetween(w, thisWeek);
    return d >= 0 && d < streakOf;
  }).length;
  const runwayWeeks = s.weekly > 0 ? Math.floor((s.salary + s.ef) / s.weekly) : 0;

  const ping = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const splitState = { tithePct: s.tithePct, bigPct: s.bigPct, salaryTarget: s.salaryTarget, salary: s.salary, efTarget, ef: s.ef, refillMode: s.refillMode, goalCount: s.goals.length };
  const sample = (n: number) => computeSplit(n, splitState);

  const logIncome = (n: number) => {
    const p = computeSplit(n, splitState);
    update((st) => {
      const ne = st.ef + p.ef;
      return {
        ...st,
        titheDue: st.titheDue + p.tithe,
        salary: st.salary + p.salary,
        invest: st.invest + p.invest,
        ef: ne,
        refillMode: st.refillMode && ne >= efTargetOf(st.weekly) ? false : st.refillMode,
        goals: p.bigstuff > 0 && st.goals.length > 0
          ? st.goals.map((g) => ({ ...g, saved: g.saved + p.bigstuff / st.goals.length }))
          : st.goals,
      };
    });
    setSheet(null);
    ping(s.refillMode && s.ef + p.ef < efTarget
      ? `${fmt(n)} in — ${fmt(p.ef)} rebuilt your safety net`
      : `${fmt(n)} in — split done, zero decisions`);
  };

  const runPayday = () => {
    const pay = Math.max(0, s.weekly - s.nextWeekDebt - (s.repay.weeksLeft > 0 ? s.repay.perWeek : 0));
    update((st) => {
      const fromEF = st.salary < pay;
      return {
        ...st,
        salary: fromEF ? st.salary : st.salary - pay,
        ef: fromEF ? Math.max(0, st.ef - pay) : st.ef,
        refillMode: fromEF ? true : st.refillMode,
        nextWeekDebt: 0,
        repay: st.repay.weeksLeft > 1
          ? { ...st.repay, weeksLeft: st.repay.weeksLeft - 1 }
          : { perWeek: 0, weeksLeft: 0 },
        paidWeeks: [...st.paidWeeks.filter((w) => w !== thisWeek), thisWeek].slice(-26),
      };
    });
    setTab("home");
    ping(`You're paid. ${streakOn + 1} weeks running — spend it freely.`);
  };

  const markTitheGiven = () => {
    update((st) => ({ ...st, titheDue: 0 }));
    ping("Given. First fruits, first.");
  };

  const recover = (mode: "borrow" | "spread" | "pass", over: number) => {
    if (over <= 0) return;
    if (mode === "borrow") {
      update((st) => ({ ...st, nextWeekDebt: st.nextWeekDebt + over }));
      ping("Handled — auto-deducted next payday.");
    }
    if (mode === "spread") {
      update((st) => ({ ...st, repay: { perWeek: st.repay.perWeek + Math.ceil(over / 4), weeksLeft: 4 } }));
      ping(`On a plan: ${fmt(Math.ceil(over / 4))}/wk lighter for 4 weeks.`);
    }
    if (mode === "pass") {
      update((st) => ({
        ...st,
        passQuarter: st.passQuarter.key === thisQuarter
          ? { ...st.passQuarter, used: st.passQuarter.used + 1 }
          : { key: thisQuarter, used: 1 },
      }));
      ping("Pass used. Zero judgment.");
    }
    setSheet(null);
  };

  const promoteWish = (wid: string) => {
    if (s.goals.length >= 3) {
      ping("All 3 slots full — retire a goal first.");
      return;
    }
    const w = s.wishlist.find((x) => x.id === wid);
    if (!w) return;
    update((st) => ({
      ...st,
      wishlist: st.wishlist.filter((x) => x.id !== wid),
      goals: [...st.goals, { id: uid(), name: w.name, cost: w.cost, saved: 0 }],
    }));
    ping(`${w.name} promoted — the ${s.bigPct}% feeds it now.`);
  };

  const buyGoal = (gid: string) => {
    const g = s.goals.find((x) => x.id === gid);
    if (!g) return;
    const leftover = g.saved - g.cost;
    update((st) => {
      const rest = st.goals.filter((x) => x.id !== gid);
      if (leftover > 0 && rest.length > 0) rest[0] = { ...rest[0], saved: rest[0].saved + leftover };
      return { ...st, goals: rest };
    });
    ping("Bought guilt-free — past you already paid for it.");
  };

  const retire = (gid: string) => {
    const g = s.goals.find((x) => x.id === gid);
    if (!g) return;
    const rest = s.goals.filter((x) => x.id !== gid);
    if (rest.length > 0 && g.saved > 0) {
      update((st) => {
        const r = st.goals.filter((x) => x.id !== gid);
        if (r.length > 0) r[0] = { ...r[0], saved: r[0].saved + g.saved };
        return { ...st, goals: r };
      });
      ping(`${g.name} retired — ${fmt(g.saved)} moved to ${rest[0].name}.`);
    } else if (g.saved > 0) {
      update((st) => ({ ...st, goals: st.goals.filter((x) => x.id !== gid), invest: st.invest + g.saved }));
      ping(`${g.name} retired — ${fmt(g.saved)} joined investments.`);
    } else {
      update((st) => ({ ...st, goals: st.goals.filter((x) => x.id !== gid) }));
      ping(`${g.name} retired. Slot open.`);
    }
  };

  const setRule = (key: "weekly" | "tithePct" | "bigPct" | "salaryTarget", value: number) => {
    update((st) => ({ ...st, [key]: Math.max(0, value) }));
  };

  const setPaydayWeekday = (d: number) => {
    update((st) => ({ ...st, paydayWeekday: d }));
  };

  return (
    <div style={{ minHeight: "100vh", background: T.bg, color: T.text, display: "flex", justifyContent: "center" }}>
      <div style={{ width: "100%", maxWidth: 430, padding: "20px 20px 104px", position: "relative" }}>
        <div style={{ display: "flex", alignItems: "center" }}>
          <div style={{ fontWeight: 800, fontSize: 19, letterSpacing: -0.4 }}>Regular</div>
        </div>

        {tab === "home" && (
          <Today weekly={s.weekly} paidThisWeek={paidThisWeek} runwayWeeks={runwayWeeks} refillMode={s.refillMode}
            ef={s.ef} efTarget={efTarget} titheDue={s.titheDue} streakOn={streakOn} streakOf={streakOf} passes={passes}
            openIncome={() => setSheet("income")} onDip={() => setSheet("recover")} goTab={() => setTab("payday")} />
        )}
        {tab === "payday" && (
          <Payday weekly={s.weekly} salary={s.salary} salaryTarget={s.salaryTarget} paydayWeekday={s.paydayWeekday}
            paidThisWeek={paidThisWeek} nextWeekDebt={s.nextWeekDebt} repay={s.repay} titheDue={s.titheDue}
            onPay={runPayday} onTithe={markTitheGiven} />
        )}
        {tab === "goals" && (
          <Goals goals={s.goals} wishlist={s.wishlist} promote={promoteWish} buy={buyGoal}
            removeWish={(id) => update((st) => ({ ...st, wishlist: st.wishlist.filter((x) => x.id !== id) }))}
            openWish={() => setSheet("wish")} />
        )}
        {tab === "rules" && (
          <Rules state={s} setRule={setRule} setPaydayWeekday={setPaydayWeekday} efTarget={efTarget}
            retire={retire} sample={sample} />
        )}

        <nav style={{ position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)", width: "100%", maxWidth: 430, background: "#0A0A0BF0", backdropFilter: "blur(14px)", borderTop: `1px solid ${T.line}`, display: "flex", padding: "12px 8px 16px", zIndex: 40 }}>
          {([
            { id: "home", label: "Today" },
            { id: "payday", label: "Payday" },
            { id: "goals", label: "Big stuff" },
            { id: "rules", label: "Rules" },
          ] as { id: Tab; label: string }[]).map((t) => (
            <button key={t.id} className="press" onClick={() => setTab(t.id)}
              style={{ flex: 1, background: "none", padding: "10px 0", color: tab === t.id ? T.text : T.faint, fontWeight: 700, fontSize: 13.5, position: "relative" }}>
              {t.label}
              {tab === t.id && <div style={{ position: "absolute", bottom: 2, left: "50%", transform: "translateX(-50%)", width: 4, height: 4, borderRadius: 99, background: T.green }} />}
            </button>
          ))}
        </nav>

        {sheet === "income" && <IncomeSheet sample={sample} onLog={logIncome} onClose={() => setSheet(null)} />}
        {sheet === "wish" && (
          <WishSheet onAdd={(name, cost) => {
            update((st) => ({ ...st, wishlist: [...st.wishlist, { id: uid(), name, cost }] }));
            setSheet(null);
            ping("Captured — decide later, never overnight.");
          }} onClose={() => setSheet(null)} />
        )}
        {sheet === "recover" && (
          <RecoverSheet weekly={s.weekly} nextWeekDebt={s.nextWeekDebt} passes={passes}
            onPick={recover} onClose={() => setSheet(null)} />
        )}

        {toast && (
          <div className="anim" style={{ position: "fixed", bottom: 98, left: "50%", transform: "translateX(-50%)", background: T.panel2, border: `1px solid ${T.line}`, color: T.text, padding: "13px 20px", borderRadius: 999, fontWeight: 600, fontSize: 14, maxWidth: 390, width: "calc(100% - 40px)", textAlign: "center", zIndex: 60, animation: "rise .25s ease" }}>
            {toast}
          </div>
        )}
      </div>
    </div>
  );
}
