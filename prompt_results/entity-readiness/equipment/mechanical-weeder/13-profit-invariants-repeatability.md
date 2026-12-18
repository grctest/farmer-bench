# Stage 13 — Profit, invariants and repeatability

**Stage verdict: Not verifiable (source-only).** **Evidence class: source-verified for wiring; nothing runtime-probed.**

**Run frame recorded (not executed):** seed `'MW-AUDIT-7'`, ruleset `standard`, default 365-day opening, horizon 365 days / 4 phases / 1,460 ticks; a hypothetical second season would use the same seed with year index advanced. **No fixed-seed 365-day dispatcher run was performed** (operator forbids tests and runtime probes), so neither entity profitability nor terminal-state reachability is claimed.

## Evidence matrix

| Question | Status | Evidence (file / symbol / literal) | Class |
|---|---|---|---|
| Purchase/lease, diesel, attach/travel, service, breakdowns, parts, lay-up, resale are all live cost seams | Pass | `buy_machine`/`lease_machine`, `refuel_machine`, `configure_machine`, `schedule_maintenance`, `repair_machine`, `lay_up_machine`, `sell_machine`/auction tools — all registered in `machineryToolEntries` and wired to engine authorities traced in stages 2–11 | source-verified |
| Weed/resistance state actually changed by the loop | Pass | `mechanicalSeedbankAfter` (+ `advanceWeedSeedbank` freshness), `weedResistanceForOrder` stamp, `fieldMoaResistance` derived relief (`crop-operations.ts`, `agronomy.ts`) | source-verified |
| Invariants and snapshots survive tick/phase/year boundary | Pass | `runTick` asserts invariants each tick (`engine/tick.ts` lines 83–90); post-invoke `assertStateInvariants` (`dispatcher.ts` line 1620); structural checks per domain (`invariants.md`) | source-verified |
| Scoring counts relevant assets/liabilities | Pass | `scoreFarmRun` machinery bucket = sum of `machine.resaleValueCents`, forced haircut 0.75, dual holding/forced bases (`scoring.ts`) | source-verified |
| Repeat season: condition/hours/service/seedbank memory persist | Pass (structural) | `MachineState` fields `engineHours`, `condition`, `odometerKm`, `lastServiceEngineHours`, `coldExposureCount` are persisted; `field.weedSeedbank`/`weedResistance` are field state; `runTick` advances across year boundary with invariants | source-verified |
| Guard paths fail safely | Pass (static) | Stage 12 matrix; no runtime-fire | source-verified |
| Fixed-seed 365-day run reaches terminal state without harness faults | **Not verifiable** | Requires an executed dispatcher/provider run; explicitly skipped | none |
| Entity profitability | **Not verifiable** | Reference-year profitability is a committed artifact on other seeds (CHANGELOG notes only seed 3 profitable in the published artifact) and does not establish `mechanical_weeder` economics; no seed was run for this entity | none |

## Complete trace / reconciliation checklist

A future authorized probe would reconcile, for seed `'MW-AUDIT-7'` standard opening:

1. Opening cash → `buy_machine` 900,000¢ debit (or `lease_machine` 20,250¢/month × 12) → verify single balanced ledger posting and one unique asset id.
2. Each `weed` work order → attach 0.5 h + 8 kph travel → `areaRateAcH` from 6.1 m → diesel burn on the tractor at 120¢/L + 15¢ delivery, 5 L reserve → `machinery-system.ts` wear/condition write.
3. Seedbank before/after per pass (`mechanicalSeedbankAfter`), resistance stamp / derived relief, `WEED_*` notice ids.
4. Service at 100 h / 500 km, Night `machineMaintenanceCostCents` debit, breakdown rolls and repair quotes/downtime.
5. Lay-up 8,500¢ once, 6-night cold-exposure cap, cold-start risk.
6. Disposal via `sell_machine` or auction → condition/hours quote, 3% + 15,000¢ fees, 7,500¢ failed-sale fee, NAV asset-to-proceeds handoff.
7. Assert `assertStateInvariants` after each call/tick and `scoreFarmRun` dual basis at terminal.

Steps 1–7 are all source-wired; none was executed. Technical support and economic viability are reported separately: **technical support = substantial/functional**, **economic viability = not established** (and the used-unit NAV gap in **MW-USED-NAV** is a concrete economic caveat that a future probe should quantify rather than assume away).

## Findings for this stage

No new finding. The two open findings (MW-USED-NAV, MW-NO-WEEDER-CALIBRATION) and the two low notes (MW-DOUBLE-BOOK-CODE, MW-RESISTANCE-PERSISTENCE) are listed in [findings-and-fixes.md](findings-and-fixes.md).

Back to [index](README.md).
