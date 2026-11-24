# Stage 6 — Execution (spray ticket, v4)

Settlement is live and the fractional-rate crash is fixed; applicator skill is still absent from spray efficacy.

**Works (FIXED F-07).** `applySprayWorkOrderCore` quantizes liquid consumption with `quantityL = Math.max(0, Math.round(effectData.rateLPerAcre * order.acres))` (`src/farmbench/engine/crop-operations.ts:474-477`), so a legal 1.5 L/ac pass leaves integer inventory and no longer trips the next-tick unsafe-quantity invariant (`invariants.ts:975`). Coverage efficacy now combines sprayer setup, scouting, drift deposition and stock factors (`crop-operations.ts:560-619`). Work orders bind a machine/operator or queue, and Night label fines post (F-12, unchanged).

**Still broken (F-06).** `workerSkillFactor` (`src/farmbench/engine/workforce.ts:534`) is called at `crop-completion.ts:1111` (harvest) and `tools/registry/labor.ts:800` (task assignment), but never in `applySprayWorkOrderCore`; the operator's applicator skill does not change spray coverage or ticket execution. Source-verified, runtime not re-probed for an A/B efficacy comparison.
