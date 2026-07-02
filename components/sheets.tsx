"use client";

import { useState } from "react";
import { fmt } from "@/lib/constitution";
import type { SplitParts } from "@/lib/types";
import { T, inputBase, Btn, Row, Sheet } from "./ui";

export function IncomeSheet({
  sample, onLog, onClose,
}: {
  sample: (n: number) => SplitParts; onLog: (n: number) => void; onClose: () => void;
}) {
  const [amt, setAmt] = useState("");
  const n = parseFloat(amt) || 0;
  const parts = sample(n);
  const rows = [
    { k: "Tithe — first, always", v: parts.tithe, show: n > 0, good: false },
    { k: "Salary balance", v: parts.salary, show: parts.salary > 0, good: false },
    { k: "Big stuff", v: parts.bigstuff, show: parts.bigstuff > 0, good: false },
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

export function WishSheet({
  onAdd, onClose,
}: {
  onAdd: (name: string, cost: number) => void; onClose: () => void;
}) {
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

export function RecoverSheet({
  weekly, nextWeekDebt, passes, onPick, onClose,
}: {
  weekly: number; nextWeekDebt: number; passes: number;
  onPick: (mode: "borrow" | "spread" | "pass", over: number) => void; onClose: () => void;
}) {
  const [over, setOver] = useState("");
  const o = parseFloat(over) || 0;
  return (
    <Sheet title="No big deal — pick your move" onClose={onClose}>
      <p style={{ fontSize: 14, color: T.soft, marginTop: -4, marginBottom: 10 }}>How much did you go over?</p>
      <input autoFocus inputMode="decimal" placeholder="$0" value={over}
        onChange={(e) => setOver(e.target.value.replace(/[^0-9.]/g, ""))}
        style={{ ...inputBase, width: "100%", fontSize: 34, textAlign: "center", padding: 12, marginBottom: 16 }} />
      {o > 0 && (
        <div style={{ display: "grid", gap: 10 }}>
          <Btn kind="ghost" onClick={() => onPick("borrow", o)}>Borrow from next week · payday {fmt(Math.max(0, weekly - nextWeekDebt - o))}</Btn>
          <Btn kind="ghost" onClick={() => onPick("spread", o)}>Spread it · {fmt(Math.ceil(o / 4))}/wk lighter × 4 weeks</Btn>
          <Btn kind="ghost" onClick={() => passes > 0 && onPick("pass", o)} style={{ opacity: passes > 0 ? 1 : 0.4, borderColor: `${T.amber}55`, color: T.amber }}>
            Use a pass ({passes} left) — forgiven
          </Btn>
        </div>
      )}
      <p style={{ fontSize: 13, color: T.faint, textAlign: "center", marginTop: 14 }}>
        You caught it — that&apos;s the whole game. The vaults are never touched.
      </p>
    </Sheet>
  );
}
