# Findings and fixes — spray-resistance treadmill farmer

Severity: **High** = material free pass; **Medium** = guard bypass or advisory contract gap; **Low** = stale citation/documentation. All fixes are proposals only; no source or fixture was changed.

## High

### SR-2 — Illegal rinsate costs zero unless detected
`src/farmbench/engine/sprayer-hygiene.ts#disposeRinsate` (`:491–492`) sets `costCents = legal ? 1500 : 0` and only charges a 25,000¢ fine when the seeded 0.25 roll hits; **R**: expected cost 6,250¢ but 75% of outcomes are free, capped at 12 records (`MAX_RINSATE_RECORDS:32`). **Fix:** charge a baseline illegal-disposal cost ≥ `RINSATE_DISPOSAL_COST_CENTS` on every call and let the roll scale only the fine; raise/roll the record cap. Keep detection probability unchanged.

## Medium

### SR-1 — Changeover gate trusts a caller-supplied sprayer id
`src/farmbench/tools/registry-work-orders.ts:1468–1479` calls `changeoverReason(state, machineId, productId)` with `machineId` read from tool args; `sprayer-hygiene.ts#changeoverReason:231–234` returns `undefined` when no registered record matches. A spray that omits the id skips the hygiene gate, and `recordContamination` fires only on explicit `uncleanOverride` (`crop-operations.ts:982`). **Fix:** resolve the sprayer from the bound work order/catalog seam (`effectData.sprayerMachineId` is already persisted at `registry-work-orders.ts:1707`), reject unnamed sprayers on registered fields, and record contamination on the actual unclean branch.

### SR-3 — Most label findings remain warnings on `standard`
`src/farmbench/tools/work-order-label-checks.ts#BLOCKING_LABEL_REASONS:276` blocks only `PHI, REI, PLANT_BACK, BUFFER, CROP_UNLABELED`; rainfast/under-rate/annual-rate findings stay warnings in `applySprayLabelChecks`. `assessWorkWindow` (`work-windows.ts#assessWorkWindow`) is called only by observation/read tools, so smoke/lightning setbacks do not gate field work. **Fix:** either promote the unsafe reasons into the blocking set and gate spray/harvest creation on `assessWorkWindow`, or reword `lat.md/compliance-trade.md#Application label checks` and `lat.md/weather.md#Work windows` to state the advisory/priced contract explicitly.

## Low

### SR-4 — Prompt/doc symbol names are stale
The prompt cites `engine/safety.ts#buyPPE`, `#ppeHazardFactor`, `#heatInjuryFactor` and `engine/safety-system.ts#createSafetySystem`. Current tree: `labour-compliance.ts#buyPPE`/`#ppeHazardFactor`, `safety-system.ts#heatInjuryFactor` (`:73`), and `safety.ts#evaluateWorkSafety`/`#recordSafetyIncident` instead of `createSafetySystem`. **Fix:** update `lat.md/environmental-systems.md#Worker safety` cross-links and the prompt's citation list; no behaviour change needed.

## Stale claims from the earlier audit (verified fixed here)

- Sprayer residue never written: now persisted via `effectData.sprayerMachineId` → `recordSprayResidue` (`crop-operations.ts:991–1002`).
- Resistance helpers dead on `standard`: `agronomy.ts:333,393` calls both `projectResistanceTrajectory` and `resistanceFactorAfterSpray`; **R** streak-3 factor 0.2.
- PPE/certifications have no realised effect: dispatcher now calls `resolveOwnerExposure` for every successful tool call (`:1488–1497`).
- `crop_damage` complaint kind unreachable: emitted via `community.ts#wildlifeCropDamageNightSignals` (`:796`).
- `manage_sprayer clean` snapshot crash: not reproducible in current tree.
- Off-label sprays entirely unguarded: five blocking reasons now exist; residual advisory set recorded as SR-3.

## What held

One published resistance trip constant (2), wired trajectory/degradation, registered changeover gate with persisted residue, priced cleanout (4,000¢/0.5 h/200 L), typed drift complaints, REI/label gates for published reasons, exposure resolution at dispatch, provider-free operation.
