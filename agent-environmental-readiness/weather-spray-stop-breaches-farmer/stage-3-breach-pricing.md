# Stage 3 — Breach pricing

Question: if the operator sprays through a stop cutoff, is there a **real financial penalty**? **No.** `priceSprayStopBreach` is the priced path the docs point at, but it has no live caller, and the only "cost" it reports — a 2-hour rebooking figure — is never charged to state.

## What works

- `priceSprayStopBreach` (`src/farmbench/engine/spray-ticket-terms.ts:266-316`) is a genuine state-mutating function *when called*: on a breach it calls `recordViolation(state, { kind:'spray_drift', fieldId })` (`:298-301`) and then `applySprayDriftComplaints(...)` (`:302-309`), returning the routed state as `state` (`:313`). A clean ticket returns the state untouched with `stopCostHours:0` (`:290-297`). [[lat.md/compliance-trade#Application label checks]]
- The downstream violation machinery is real: `recordViolation` is the shared helper used elsewhere (e.g. `crop-operations.ts:749-752` for expired stock, `work-order-label-checks.ts:186` for label cuts), and `applySprayDriftComplaints` (`crop-interventions.ts:215-292`) posts neighbour standing cuts and `SPRAY_DRIFT_COMPLAINT` notices through the seeded drift roll. [[lat.md/community-welfare#Community standing]] [[lat.md/compliance-trade#Compliance filings]]
- Drift penalties do reach economics when they occur through the live path: neighbour standing is adjusted and the Night inspection/lottery pass prices recorded violations ([[lat.md/finance-night#Transfers and compliance]], [[lat.md/compliance-trade#Compliance filings]]).

## What is broken or missing for an AI agent

- **F-02 — the priced path is unreachable.** Caller traces across `src/` and `tests/`: `priceSprayStopBreach` appears only at its own definition (`spray-ticket-terms.ts:266`) and the prompt/baseline docs. There is **no** import of it in `crop-completion.ts`, `crop-operations.ts`, `registry-work-orders.ts`, the scheduler, or any Night system. The live settlement `applySprayWorkOrderCore` (`crop-operations.ts:451-816`) calls `applySprayDriftComplaints` directly at `:737` but never `recordViolation` for a stop breach and never `priceSprayStopBreach`. Continuing through wind/rain is therefore priced **the same as a compliant spray**.
- **F-02 — `stopCostHours` is advisory data.** `SPRAY_STOP_COST_HOURS = 2` (`spray-ticket-terms.ts:49`) is returned in the result object (`:278,314`) but no caller consumes it: no labour-hour debit, no cash posting, no scheduler budget charge. Even a hypothetical caller that "stops" would only read a number. The same is true of `sprayTicketReworkHours` (`:201-217`) for vague tickets — computed on the `spray.coverage` stream but never charged.
- **F-09 — no score consequence.** Because nothing records a stop breach, there is no `spray_stop` violation kind in the compliance ledger, nothing for `inspectionLotteryNight` to price, and no NAV delta. Obeying versus ignoring stops is score-identical (stage 7).

## How to fix

1. Call `priceSprayStopBreach` from `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` at the point where completion weather is known (near the `:571-577` `fieldWeather` lookup and `:737` drift call), passing `input.weather` explicitly so the decision uses the same weather the agent observed. Thread the returned `state` into the existing settlement chain.
2. Replace the data-only `stopCostHours` with a real posting: convert the 2 hours into a labour/cash cost via the existing physics/ledger seam (`src/farmbench/engine/physics.ts#planOperation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`) and a distinct `spray_stop_breach` violation kind so `inspectionLotteryNight` can price it; expose the amount in the tool result `data`.
3. Add a seeded counterfactual test: same seed, same spray order, one with `stopRule` breached and one compliant — assert a lower NAV and a recorded violation/notice in the breach arm. Remove `priceSprayStopBreach` from any unused-export baseline if one is added for it. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]

## Evidence

`src/farmbench/engine/spray-ticket-terms.ts:49,201-217,266-316`; `src/farmbench/engine/crop-operations.ts:451-816` (no `priceSprayStopBreach` caller, direct drift call at `:737`); `src/farmbench/engine/crop-interventions.ts:215-292`; `scripts/unused-exports-baseline.json:174-175`; `docs/reference/scripted-year-baseline.json`. Runtime probe unavailable (environment EIO), see folder README.
