# Stage 7 — Observation and alerts (`option position`)

**Stage verdict: Functional (source-verified).**

| Gate | Evidence |
|---|---|
| Tools | `get_options` (phase `*`, action `get_positions`), `get_observation` deadlines/opportunities. |
| Handler | Publishes positions with engine marks, margin, unrealized P&L; `settle_option` result reports ignored caller mark/exercise. |
| Engine | `optionMarkValueCents` (`:318-328`), `optionTimeValueCents` (`:282-315`), `optionDaysUntilExpiry` views. |
| Scheduler/Night | Margin-call notices and auto-settlement notices feed observation. |
| State/invariants | Read-only. |
| Ledger/NAV | No posting from reads. |
| Symbols | `advanced-systems.ts#get_options:167+`; `options.ts#optionMarkValueCents`. |

**Evidence matrix:** position/terms/next deadline/collateral (margin) and enabling tools disclosed — source-verified. Note OP-02: the displayed `premiumCentsPerUnit` may disagree with the ledger premium at non-neutral standing.

**No new finding** (OP-02 recorded in stage 3). **Regressions:** positive — status premium equals ledger charge at neutral standing; negative — a forged caller price appears only in `ignoredArgs`.
