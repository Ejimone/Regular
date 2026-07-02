export type Goal = { id: string; name: string; cost: number; saved: number };
export type Wish = { id: string; name: string; cost: number };

export type AppState = {
  v: 1;
  /* rules */
  weekly: number;
  tithePct: number;
  bigPct: number;
  salaryTarget: number;
  paydayWeekday: number; // 0 = Sunday … 6 = Saturday
  /* buckets */
  salary: number;
  ef: number;
  invest: number;
  titheDue: number;
  refillMode: boolean;
  goals: Goal[];
  wishlist: Wish[];
  /* failure system */
  nextWeekDebt: number;
  repay: { perWeek: number; weeksLeft: number };
  passQuarter: { key: string; used: number };
  /* payday history */
  paidWeeks: string[]; // week keys, most recent last
  firstWeek: string;
  updatedAt: number;
};

export type SplitParts = {
  tithe: number;
  salary: number;
  ef: number;
  bigstuff: number;
  invest: number;
};

export type SyncStatus = "local" | "syncing" | "synced" | "offline" | "error";
