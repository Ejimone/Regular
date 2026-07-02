Pocket Salary
Build brief for a simple PWA — personal finance accountability app

What this app is

A personal payroll system for someone with irregular income from multiple jobs. The user logs every earning; the app automatically splits it by fixed rules (“the constitution”). The user pays themselves a fixed weekly salary and spends it freely — the app never tracks expenses. It is not a budgeting or transaction-tracking app. It is a rules engine plus a weekly ritual.

Design philosophy: light on information, encouraging action, zero guilt. Failure is a normal state with built-in recovery paths — never a red screen, never a dead streak. The user should be able to open the app, glance for three seconds, and close it.

The constitution (core split logic)

Every logged earning is split instantly and automatically, in this order:

Order
Destination
Rule
1
Tithe
10% of gross. Always first. Overrides everything, including refill mode.
2 (refill only)
Emergency Fund rebuild
If the fund was previously drawn from, 100% of what remains goes here until the fund is back at its cap. Steps 3–5 are skipped.
3
Salary Wallet top-up
Fill up to its target (default: 4 weekly paydays ahead, i.e. $800).
4
Big Stuff
5% of gross, split evenly across active goals. Skipped if no active goals.
5
Emergency Fund, then Investments
Everything left fills the Emergency Fund to its cap; any overflow goes to Investments.
Emergency Fund cap (Dave Ramsey style): the fund caps at 12 months of salary, computed dynamically as 52 × weekly salary. At $200/week that is $10,400. If the user changes the weekly salary, the cap recalculates. Once full, the fund accepts nothing more — surplus flows to Investments.

Refill mode: triggered the moment a payday draws from the Emergency Fund (dry spell). While active, splits follow the refill rule above (tithe, then everything to the fund). Refill mode ends automatically when the fund is back at its cap.

All percentages, the weekly salary, and the salary-wallet target are user-editable in Setup. Defaults: tithe 10%, big stuff 5%, weekly salary $200.

Money buckets

• Tithe due — accumulates 10% of each earning; user taps “Mark as given” to clear it.
• Salary Wallet — holds upcoming paydays; drained $200/week.
• Emergency Fund — capped at 52 × weekly salary. One-way: no withdraw button exists. Its only outflow is funding paydays during a dry spell.
• Investments — receives overflow. One-way: no withdraw button exists, period.
• Big Stuff goals — maximum 3 active at any time (hard cap). Fed by the 5% trickle, split evenly. Retiring a goal transfers its saved balance to the next goal (or to Investments if none). When a goal is fully funded, show a “buy it guilt-free” action that closes it.
• Wishlist — unlimited capture of wants (name + cost). Promoting a wishlist item to a goal is only possible when a slot is free.
Screens (4 tabs + sheets)

1. Today
One glance: big status (“Paid ✓” or the $200 waiting), Runway (weeks of paydays covered by salary wallet + emergency fund), Shield (fund % of cap), and a single “+ I earned money” button. Contextual cards appear only when relevant: tithe due, refill-mode banner. A small “I dipped beyond my weekly — fix it” link opens recovery.

2. Payday
The Sunday ritual. Shows tithe to give, this week’s payday (minus any borrow/repay adjustments), and its source (Salary Wallet, or Emergency Fund in a dry spell). One button: “Send $200 to my spending account.” The user makes the real bank transfer themselves and confirms here. A weekly reminder notification for this is the only notification the app needs.

3. Big Stuff
Active goals (max 3) with progress bars; wishlist below with promote/remove; “+ Capture a want”.

4. Setup
Weekly salary, tithe %, big-stuff %, salary-wallet target; a “try the split” simulator (enter a hypothetical amount, see the breakdown); read-only vault balances; goal retirement. Emergency fund cap is displayed but derived (52 × weekly), not directly edited.

Sheets
Income logging (amount → live split preview → confirm), capture-a-want, and recovery.

The failure system (important — keep this spirit)

When the user reports overspending their weekly amount, offer three moves, never judgment:

• Borrow from next week — next payday is reduced by the overage, automatically.
• Spread it — repay over 4 weeks; each payday slightly reduced.
• Screw-it pass — 2 per quarter; the overage is simply forgiven. Vaults are never touched.
• Streaks bend, don’t break: show “paid on time X of last Y weeks,” never a broken-streak state.
• Copy tone throughout: warm, brief, encouraging. Amber for caution. No red anywhere in the app.
Technical requirements

• PWA: installable (manifest + service worker), works fully offline, mobile-first (~430px), fast.
• No backend, no accounts, no bank connections. All data local to the device (localStorage or IndexedDB), with a simple JSON export/import for backup.
• All amounts and rules persist between sessions; weekly payday state resets each Sunday (or user-chosen payday weekday).
• A working React prototype (single file) accompanies this brief — use it as the reference for flows, split math, copy, and feel. Visual identity: pale sage/deep green, rounded and friendly, one big number, minimal chrome.
Deliberately out of scope

Expense tracking, transaction categories, bank/API integrations, budgets, charts and analytics, multi-user. If a feature makes the user think more than once a week, it doesn’t belong.

Everything not specified here is the developer’s call — keep it simple, keep it fun, ship it.