# Changeover hygiene

The `UNCLEANED_CHANGEOVER` gate now fires from live state at work-order creation and residue is persisted at completion; the gate still trusts a caller-supplied machine id.

- **S** `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` reads `machineId`/`implementId` at `:1468–1470`, calls `src/farmbench/engine/sprayer-hygiene.ts#changeoverReason` (`:1471`) and returns the reason as the result code when an incompatible residue mode is recorded (`:1474–1479`). `effectData.sprayerMachineId` is persisted at `:1707` and declared in `src/farmbench/engine/scheduler/work-orders.ts:188`.
- **S** `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` (`:991–1002`) prefers `effectData.sprayerMachineId` over the completed order's nulled `machineId` and calls `#recordSprayResidue`, which writes `residueProductId`/`residueMode` for registered sprayers (`sprayer-hygiene.ts#recordSprayResidue:202`). **STALE:** the earlier "residue never written" critical.
- **S** `manage_sprayer` (`src/farmbench/tools/registry/sprayer-hygiene.ts`) exposes `register`/`clean`/`status`/`dispose_rinsate`; `cleanSprayer` charges 4,000¢, 0.5 h labour and 200 L water (`sprayer-hygiene.ts#cleanSprayer:341`, `CLEANOUT_COST_CENTS:39`).
- **S / finding** an unregistered or omitted machine id makes `changeoverReason` return `undefined` (`sprayer-hygiene.ts:231–234`), so an agent can skip the gate by not naming the machine; `recordContamination` is only invoked on explicit `uncleanOverride` (`crop-operations.ts:982–984`), not on a covert unclean changeover. Finding SR-1 (Medium): derive the sprayer id from the bound work order/catalog instead of caller arguments, or reject unnamed sprayers on registered fields.
- **STALE** `manage_sprayer clean` snapshot crash from v2: current `sprayer-hygiene.ts` uses immutable spreads; not reproducible here.

Verdict: the documented gate exists and is state-backed; caller-controlled machine identity is the residual hole.
