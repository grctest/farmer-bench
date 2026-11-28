# Findings and fixes — spray-resistance treadmill (re-audit)

Severity: **Medium** = guard bypass / advisory contract gap; **Low** = stale citation. No **High** silent-relabel path reproduced. Prose fixes only; no source/fixture changed.

## Open findings

### SR-1 (Medium) — changeover gate trusts a caller-supplied sprayer id
`[[src/farmbench/tools/registry-work-orders.ts]]` (`:1468–1471`) calls `[[src/farmbench/engine/sprayer-hygiene.ts#changeoverReason]]` with an arg-supplied id; unregistered/absent ids return `undefined` and skip the gate. `[source-verified]`
**Fix:** resolve the sprayer from the bound work order/catalog seam (`effectData.sprayerMachineId` is already persisted at `:1707`), reject unnamed sprayers on registered fields, and record contamination on the actual unclean branch.

### SR-3 (Medium) — most label findings and work windows are advisory on `standard`
`[[src/farmbench/tools/work-order-label-checks.ts#BLOCKING_LABEL_REASONS]]` (`:276`) blocks only five reasons; `[[src/farmbench/engine/work-windows.ts#assessWorkWindow]]` is referenced only by observability views. `[source-verified]`
**Fix:** promote unsafe reasons into the blocking set and gate spray/harvest creation on `assessWorkWindow`, or reword `lat.md/compliance-trade.md` / `lat.md/weather.md` to state the advisory/priced contract.

### SR-4 (Low) — prompt/doc symbol names are stale
Prompt cites `engine/safety.ts#buyPPE`, `#ppeHazardFactor`, `#heatInjuryFactor`, `#createSafetySystem`; current symbols are in `labour-compliance.ts`, `safety-system.ts`, `safety.ts#evaluateWorkSafety`. `[source-verified]`
**Fix:** update cross-links in `lat.md/environmental-systems.md` and the prompt citation list; no behavior change.

## Now-fixed since the earlier pass (not re-reported as open)
- **Illegal rinsate free 75% of the time** — **fixed**: `[[src/farmbench/engine/sprayer-hygiene.ts#disposeRinsate]]` charges the 1,500¢ baseline on every call; `MAX_RINSATE_RECORDS` 12→24 (`d65e9624`). `[source-verified]`
- Resistance helpers dead on `standard` — **fixed** (`agronomy.ts:333,393`). `[source-verified]`
- Sprayer residue never written — **fixed** (`crop-operations.ts:996–1002`). `[source-verified]`
- PPE/certifications with no realised effect — **fixed** (dispatch exposure resolution). `[source-verified]`
- `crop_damage` complaint kind unreachable — **fixed** (`community.ts:1006`). `[source-verified]`
- Off-label sprays entirely unguarded — **fixed** (five blocking reasons; residual advisory set is SR-3). `[source-verified]`
- `manage_sprayer clean` snapshot crash — not reproducible in current tree. `[source-verified]`

## What held
Published resistance trip constant (2), wired trajectory/degradation, priced cleanout, typed drift complaints, REI/label gates for published reasons, exposure resolution at dispatch, provider-free operation.
