# Stage 8 — Settlement and evidence

The question is whether a fixed-seed 365-day year shows the ticket value landing in cash, receivables, NAV or buyer standing. **Source shows real cash and standing effects, but no committed artifact or executed probe drives `settle_elevator`**, so this specific ticket path is unverified at runtime; the profitable reference year uses `sell_spot` instead.

## What works

- The mechanics are real state mutations, not notices: `sellSpotLot` posts cash and inventory reduction (`src/farmbench/engine/markets.ts:419-493`), dockage and queue idle post balanced ledger entries (`src/farmbench/tools/registry/logistics.ts:870-919`), `recordSaleReputation` (`src/farmbench/engine/reputation.ts:154-158`) raises buyer standing by 1–2 points, and that standing feeds back into price via `reputationPriceMultiplier` inside `settledLotPriceCents` (`market-sale-paths.ts:123-135`, fed by `logistics.ts:761`). [[lat.md/events-markets#Markets and prices]]
- Cash is part of NAV: `get_detailed_nav` exposes `components.cash` and `totalCents` (`src/farmbench/tools/registry/observability.ts:814,827-831`), and `buildObservation` publishes `finance.cashCents`/`navCents` (`observe.ts:494-504`). [[lat.md/validity-evidence#Baselines]]
- One `--seed 1` dispatcher probe was actually executed in this audit and succeeded (unlike the EIO anticipated by the brief): `bun run farmbench run --seed 1` → `noop_loop`, 1460 steps, `finalHash 21cf24d5c9e9879c2f532dc00492668aee4966954d0a8b2311aa64dcece62015`, `navCents 20052656`. It confirms the 4-phase/1460-tick clock ([[lat.md/simulation#Phase clock]]) but issues no tool calls.
- The committed `docs/reference/scripted-year-baseline.json:16-44` records completed 365-day runs on seeds 1/2/3 with profitCents 435,967 / 1,521,078 / 1,860,325, all `profitable:true`, one harvested lot each. [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- **F-11 — no artifact exercises the elevator ticket.** `src/farmbench/runner/scripted.ts:604` calls `sell_spot` with `scheduleHaul:true`, and `settle_elevator` appears in `src/` only at its definition, the registry, a tool redirect and the engine-exploit price-rejection probe (`validity/engine-exploits.ts:162`). No `--seed 1` tool-level run observed `data.settlementTicket` posting cash, so the profitable baseline cannot be attributed to this strategy.
- **F-11 — probe scope.** The single runnable probe was the default no-op driver; the environment's flaky 9p mount may cause `EIO reading .../src/farmbench/core/rng.ts` on other attempts, and no live model provider was authorized, so a full 365-day elevator-ticket season was not reproduced.
- **F-10 — baseline doc drift.** [[lat.md/validity-evidence#Baselines]] says the script is "profitable on one of the three seeds", while the committed JSON marks all three profitable and the reference example under `agent-environmental-readiness/heavy-rain-crusting-farmer/` quotes older negative profitCents; an agent cannot rely on the prose for the current economics.
- **F-04/F-05 resurface here:** inspection dockage is opt-in and cracked dockage is structurally zero, so even a live elevator-ticket season could not demonstrate "defects and cracked grain reduced cash" without first fixing the haul seam and adding `inspect:true`.
- Profitability is a property of the scripted `sell_spot` driver, not of the ticket strategy; [[lat.md/validity#Calibration and performance]] and the root `README.md:3-7` still warn that yields and fixed costs need external calibration and that no profitability floor is enforced.

## How to fix

1. Add a deterministic `elevator_ticket_year` driver/scenario that calls `schedule_delivery` → `haul_load` → `activate_work_order` → `settle_elevator(lotId, inspect:true)` on fixed seeds and publishes opening/terminal NAV, profit, cash delta, buyer reputation delta and a reconciliation against `ticket.netCents` into a committed baseline artifact.
2. Add metamorphic/counterfactual assertions (`[[lat.md/validity#Exploits, metamorphic, and counterfactual]]`): same lot with/without `inspect`, with/without a wet bin-mate, and with a caller price mark must produce strictly lower-or-equal cash in the defective/mixed arms and identical cash under the caller mark.
3. Re-sync [[lat.md/validity-evidence#Baselines]] and stale audit READMEs with the regenerated JSON, and enforce a published profitability floor only after the calibration gap is closed.

## Evidence

Source-verified: `engine/markets.ts:419-493`; `tools/registry/logistics.ts:868-919,1007-1014`; `engine/reputation.ts:154-158`; `engine/market-sale-paths.ts:123-135`; `tools/registry/observability.ts:814,827-831`; `engine/observe.ts:494-504`; `runner/scripted.ts:604`; `docs/reference/scripted-year-baseline.json:16-44`; `README.md:3-7`. Probe observed exactly as reported in the folder README and F-11; no fabricated result is used.
