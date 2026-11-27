# Stage 3 — Compliance gate

**Question.** Does `deadStockCompliance` mutate state or only log? **Verdict: REAL STATE CHANGE.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `disposalClock` (`src/farmbench/engine/livestock-husbandry.ts:1340-1394`) returns `DISPOSAL_LATE` with `fineCents: LATE_DISPOSAL_FINE_CENTS` (15,000c at `:1327,1383`) when the deadline is missed.
- `[SV]` Live writer: `husbandry_task` (`src/farmbench/tools/registry/animal-care.ts:301`) calls `disposalClock` at `:608`; on `DISPOSAL_LATE` it calls `payCost(..., LATE_DISPOSAL_FINE_CENTS, 'losses')` at `:658-664` and subtracts 2 health points from the herd (`:665-675`). Timely renderer/compost disposal charges 5,000c/1,500c (`:642-656`).
- `[SV]` Night compounding: `staleDisposalClock` (`livestock-husbandry.ts:1425-1455`) and the charge at `:1504+` add a growing fine and standing/outbreak effects, so lateness is not a one-off notice.

No defect. This refutes the suspected "notice-only" seam.
