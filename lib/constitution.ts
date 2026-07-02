import type { AppState, SplitParts } from "./types";

/* ----- the constitution: tithe → refill → salary → big stuff → fund cap → invest ----- */
export function computeSplit(
  amount: number,
  S: Pick<AppState, "tithePct" | "bigPct" | "salaryTarget" | "salary" | "ef" | "refillMode"> & {
    efTarget: number;
    goalCount: number;
  }
): SplitParts {
  const tithe = amount * (S.tithePct / 100);
  let rest = amount - tithe;
  const parts: SplitParts = { tithe, salary: 0, ef: 0, bigstuff: 0, invest: 0 };
  if (S.refillMode && S.ef < S.efTarget) {
    const need = S.efTarget - S.ef;
    parts.ef = Math.min(rest, need);
    parts.invest = rest - parts.ef;
    return parts;
  }
  const salaryNeed = Math.max(0, S.salaryTarget - S.salary);
  parts.salary = Math.min(rest, salaryNeed);
  rest -= parts.salary;
  if (S.goalCount > 0) {
    parts.bigstuff = Math.min(rest, amount * (S.bigPct / 100));
    rest -= parts.bigstuff;
  }
  const efNeed = Math.max(0, S.efTarget - S.ef);
  parts.ef = Math.min(rest, efNeed);
  parts.invest = rest - parts.ef;
  return parts;
}

export const efTargetOf = (weekly: number) => weekly * 52;

/* ----- calendar: weeks anchored on the payday weekday, quarters for passes ----- */
const dstr = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Key of the payday week containing `d`: the date of its most recent payday weekday. */
export function weekKey(d: Date, paydayWeekday: number): string {
  const date = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diff = (date.getDay() - paydayWeekday + 7) % 7;
  date.setDate(date.getDate() - diff);
  return dstr(date);
}

export function quarterKey(d: Date): string {
  return `${d.getFullYear()}-Q${Math.floor(d.getMonth() / 3) + 1}`;
}

export function weeksBetween(fromKey: string, toKey: string): number {
  const parse = (k: string) => {
    const [y, m, day] = k.split("-").map(Number);
    return new Date(y, m - 1, day).getTime();
  };
  return Math.round((parse(toKey) - parse(fromKey)) / (7 * 864e5));
}

export const PASSES_PER_QUARTER = 2;
export const STREAK_WINDOW = 12; // "paid on time X of last Y weeks"

export function defaultState(now = new Date()): AppState {
  const paydayWeekday = 0;
  return {
    v: 1,
    weekly: 200,
    tithePct: 10,
    bigPct: 5,
    salaryTarget: 800,
    paydayWeekday,
    salary: 0,
    ef: 0,
    invest: 0,
    titheDue: 0,
    refillMode: false,
    goals: [],
    wishlist: [],
    nextWeekDebt: 0,
    repay: { perWeek: 0, weeksLeft: 0 },
    passQuarter: { key: quarterKey(now), used: 0 },
    paidWeeks: [],
    firstWeek: weekKey(now, paydayWeekday),
    updatedAt: Date.now(),
  };
}

export const uid = () => Math.random().toString(36).slice(2, 9);

export const fmt = (n: number) =>
  "$" +
  (Math.abs(n) >= 1000
    ? Math.round(n).toLocaleString()
    : n.toLocaleString(undefined, { maximumFractionDigits: 2 }));
