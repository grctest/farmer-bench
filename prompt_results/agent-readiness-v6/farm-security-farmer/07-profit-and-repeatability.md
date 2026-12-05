# Stage 7 — Profit and repeatability (79)

| Dimension | Evidence (source-verified arithmetic; runtime NOT probed) |
|---|---|
| Tool/schema | full loop tools stages 2–4 |
| Registration/handler/engine/Night/state/observation/ledger | see stages 1–6 |
| Repeatability | controls persist 365 days (`persistenceDays:365`, elapsed computed across years `:446-461,478-481`) — install day 1 covers the season, then expires; alarms prune/recover (stage 4); patrol stamps refresh. Second cycle = reinstall after expiry + re-patrol — source-plausible, not probed |
| Invariants | `assertSecurityState` unique/capped (`invariants-extra.ts:1675-1712`); called from the invariant sweep (grep-verified import/call site in `invariants-extra.ts`) |
| NAV | control/patrol/investigate costs expensed to `repairs` (no asset bucket) ⇒ NAV falls by full cost immediately; avoided theft loss is the only offset |
| Economics | max raw theft loss/year = 25,000c (high severity, `transfers-night.ts:172-177`), one theft night/year (`events.ts:777-793`). Best case factor 0.05 ⇒ saving ≤23,750c/yr. Cheapest control = lock 45,000c (`farm-security.ts:37-43`); lighting 180,000c, alarm 260,000c, GPS 120,000c. Weekly patrols = 1,200×52 = 62,400c/yr for a ×0.9 that theftNight never applies. **No combination breaks even within 365 days** — source-derived impossibility, stronger than a missed probe |
| File:symbol | `engine/farm-security.ts#SECURITY_CONTROLS`; `engine/scoring.ts#scoreFarmRun` (repairs/payables flow) |
| Verdict | Technical: Partially functional. Economic: **Not viable** (persona profitability not established — disproven for the 365-day horizon by the arithmetic above). |

Protected-vs-unprotected fixed-seed comparison: not run (no probe authorized); the arithmetic bound above makes the comparison outcome-independent for control purchase within one year.
