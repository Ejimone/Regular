"use client";

import { useState, useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { fmt } from "@/lib/constitution";

/* ----- REGULAR design system -----
   Cash App × Tesla — near-black, one confident money-green,
   native iOS type, pill buttons, hairline borders. */
export const T = {
  bg: "#0A0A0B", panel: "#141416", panel2: "#1C1C1F", line: "#26262A",
  text: "#FFFFFF", soft: "#96969E", faint: "#5B5B63",
  green: "#00D65C", greenDeep: "#00B84E",
  amber: "#F5A623",
};

export const FONT =
  "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text', 'Segoe UI', Roboto, sans-serif";

export const inputBase: CSSProperties = {
  fontFamily: FONT, fontWeight: 700, borderRadius: 16,
  border: `1px solid ${T.line}`, background: T.panel2, color: T.text,
  fontVariantNumeric: "tabular-nums",
};

export function CountUp({ value, style }: { value: number; style?: CSSProperties }) {
  const [disp, setDisp] = useState(value);
  const prev = useRef(value);
  useEffect(() => {
    const from = prev.current, to = value;
    prev.current = value;
    if (from === to) return;
    const t0 = performance.now(), dur = 600;
    let raf: number;
    const tick = (t: number) => {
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

export const Label = ({ children, color = T.faint }: { children: ReactNode; color?: string }) => (
  <div style={{ fontSize: 12, fontWeight: 600, letterSpacing: 0.4, color }}>{children}</div>
);

export const Card = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => (
  <div style={{ background: T.panel, borderRadius: 24, padding: 20, border: `1px solid ${T.line}`, ...style }}>
    {children}
  </div>
);

export const Btn = ({
  children, onClick, kind = "green", style,
}: {
  children: ReactNode; onClick?: () => void; kind?: "green" | "ghost" | "panel"; style?: CSSProperties;
}) => (
  <button className="press" onClick={onClick} style={{
    width: "100%", padding: "17px 20px", borderRadius: 999, fontSize: 16, fontWeight: 700, fontFamily: FONT,
    background: kind === "green" ? T.green : kind === "ghost" ? "transparent" : T.panel2,
    color: kind === "green" ? "#00230F" : T.text,
    border: kind === "ghost" ? `1px solid ${T.line}` : "none", ...style,
  }}>{children}</button>
);

export const Row = ({
  k, v, warn, good, big, delay,
}: {
  k: ReactNode; v: ReactNode; warn?: boolean; good?: boolean; big?: boolean; delay?: number;
}) => (
  <div className="anim" style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: "10px 0", borderBottom: `1px solid ${T.line}`, animation: delay != null ? `rise .4s ${delay}ms both` : "none" }}>
    <span style={{ fontSize: 14, fontWeight: 500, color: warn ? T.amber : good ? T.green : T.soft }}>{k}</span>
    <span style={{ fontWeight: 700, fontSize: big ? 22 : 15, color: warn ? T.amber : good ? T.green : T.text, fontVariantNumeric: "tabular-nums" }}>{v}</span>
  </div>
);

export const Bar = ({ pct, color = T.green }: { pct: number; color?: string }) => (
  <div style={{ height: 6, background: T.panel2, borderRadius: 99, marginTop: 10, overflow: "hidden" }}>
    <div style={{ width: `${Math.min(100, pct)}%`, height: "100%", background: color, borderRadius: 99, transition: "width .6s cubic-bezier(.2,.8,.2,1)" }} />
  </div>
);

export function HoldButton({ label, holdLabel, onDone }: { label: string; holdLabel: string; onDone: () => void }) {
  const [p, setP] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const start = () => {
    const t0 = performance.now();
    timer.current = setInterval(() => {
      const pct = Math.min(100, ((performance.now() - t0) / 850) * 100);
      setP(pct);
      if (pct >= 100) {
        if (timer.current) clearInterval(timer.current);
        setP(0);
        onDone();
      }
    }, 16);
  };
  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    setP(0);
  };
  return (
    <button className="press" onPointerDown={start} onPointerUp={stop} onPointerLeave={stop}
      style={{ width: "100%", padding: 18, borderRadius: 999, position: "relative", overflow: "hidden", background: T.panel2, border: `1px solid ${T.green}44`, color: T.text, fontFamily: FONT, fontWeight: 700, fontSize: 16 }}>
      <div style={{ position: "absolute", inset: 0, width: `${p}%`, background: T.green, transition: p === 0 ? "width .3s" : "none" }} />
      <span style={{ position: "relative", color: p > 45 ? "#00230F" : T.text }}>{p > 0 ? holdLabel : label}</span>
    </button>
  );
}

export const Sheet = ({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) => (
  <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "#000000B3", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 50 }}>
    <div onClick={(e) => e.stopPropagation()} className="anim" style={{ background: T.panel, width: "100%", maxWidth: 430, maxHeight: "88vh", overflowY: "auto", borderRadius: "28px 28px 0 0", padding: "20px 22px 32px", animation: "sheetUp .3s cubic-bezier(.2,.8,.2,1)" }}>
      <div style={{ width: 40, height: 4, background: T.line, borderRadius: 99, margin: "0 auto 18px" }} />
      <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 14 }}>{title}</div>
      {children}
    </div>
  </div>
);
