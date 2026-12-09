# Findings and fixes - wet-traffic compaction

Ranked by severity. Runtime was **not re-probed**; every finding is source-verified.

Counts: Critical 0 / High 0 / Medium 1 / Low 2.

---

## WTC-01 (Medium; scope corrected) - Order-time compaction uplift reads static saturation, not live WFPS

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/crop-operations.ts:1715-1718` (`applyFieldOperationCompletion`, till branch); `src/farmbench/engine/crop-completion.ts:1187-1204` (`applyPlantCompletion`).
- **Why:** `compactionUplift` prefers live water-filled pore space and only falls back to static saturation (`soil-grading.ts:107`). Both work-order writers pass `saturation: field.soil.saturation` and never pass `waterFilledPoreSpace`, so the wetness term is the static fraction even though the engine already computes dynamic WFPS (`soil.ts#waterFilledPoreSpace`, used at harvest settlement `crop-completion-harvest.ts:731`). A field that is wet by dynamic WFPS but below the 0.85 static threshold gets no wet uplift (under-charge); a field with high static saturation but low live WFPS is over-charged.
- **Exact fix:** at both call sites compute `const wfps = dynamicWaterFilledPoreSpace(field.soil);` and pass `waterFilledPoreSpace: wfps` alongside `saturation: field.soil.saturation`. Leave `compactionUplift`'s fallback unchanged so callers without a live reading stay correct.
- **Regression scenario - positive:** seed where a field is at dynamic WFPS > 0.85 but static saturation <= 0.85; a heavy till pass must now produce a strictly larger `field.compaction` delta than before the fix.
- **Regression scenario - negative:** a dry field (WFPS <= 0.85) must produce the identical compaction as before, and a controlled-traffic lane must still halve the uplift.
- Re-verified: both writers still pass only `saturation` (`crop-operations.ts:1715-1718`, `crop-completion.ts:1187-1204`), `compactionUplift` still prefers `waterFilledPoreSpace` (`soil-grading.ts:107`), and harvest settlement still passes live WFPS (`crop-completion-harvest.ts:731`) (source-verified). Scope was incomplete: the flat `+0.15` wet base is also keyed on static `saturation > 0.85` at `crop-operations.ts:1719-1722` and `crop-completion.ts:1205-1210`, so fixing only the `compactionUplift` argument leaves half the wet penalty on the static value.
- Improved fix: compute `const wfps = dynamicWaterFilledPoreSpace(field.soil)` once per writer and use it for both the `compactionUplift` argument and the `+0.15` wet-base test (`wfps > 0.85`), keeping `saturation` only as the documented fallback inside `compactionUplift`. Regression: a wet-by-WFPS/dry-by-saturation field gains the wet base and the uplift together; a dry field loses both; the lane halving is unchanged.

---

## WTC-02 - Settlement re-applies a machine-free wet uplift on already-persisted compaction

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/soil-grading.ts:536-543` (`soilGradingQualityFactor`).
- **Why:** the persisted `field.compaction` already contains the pass uplift from Stage 3 and the Night relief. `soilGradingQualityFactor` adds a second `compactionUplift({saturation, waterFilledPoreSpace})` with no implement weight, tyre pressure or traffic lane, so whenever compaction > 0 and WFPS is known it adds a flat `0.02` wet base independent of the machine that actually caused the compaction. The consequence is a small double count and a lane-blind settlement term.
- **Exact fix:** either (a) remove the `wetUplift` fold and read `input.compaction` directly, or (b) thread the same machine inputs (`implementWeightKg`, `tyrePressureKpa`, `trafficLaneId`) into `SoilGradingQualityInput` so the settlement term matches the write. Option (a) is the smaller change and keeps one authority.
- **Regression scenario - positive:** a field with persisted compaction 0.2 and WFPS 0.9 must settle at the compaction-only factor after the fix, not 0.2 + 0.02.
- **Regression scenario - negative:** a field with compaction 0 must be unchanged (wetUplift is already gated on `compaction > 0`).
- Re-verified: `soilGradingQualityFactor` still re-applies `compactionUplift({saturation, waterFilledPoreSpace})` with no machine inputs (`soil-grading.ts:536-543`), and harvest settlement is the caller that supplies live WFPS (`crop-completion-harvest.ts:731-732`) (source-verified).

---

## WTC-03 - Work-order trafficability gate reads a persisted flag that can be stale

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/tools/registry-work-orders.ts:653-657`.
- **Why:** the gate passes `field.trafficable || trafficOverride`, a boolean written by the last agronomy tick (`agronomy.ts:1412-1506`), rather than evaluating `isTrafficable(field.soil)` at order time. `get_field_status` exposes `trafficableAsOf` precisely because the value can lag. Between ticks (e.g. rain immediately after the agronomy pass) an order can be accepted on a field that is now too wet.
- **Exact fix:** gate on live soil truth - `isTrafficable(field.soil) || trafficOverride` - or refuse when `trafficableSourceTick` is older than `state.clock.ticks` and require a fresh read. Keep `trafficOverride` as the explicit escape hatch.
- **Regression scenario - positive:** with `field.trafficable === true` but `field.soil` now saturated, a till order must be refused after the fix.
- **Regression scenario - negative:** a genuinely trafficable field with a matching tick must still accept the order; `trafficOverride` must still bypass.
- Re-verified: the gate still passes `field.trafficable || trafficOverride` (`registry-work-orders.ts:653-657`), while `isTrafficable(field.soil)` is available at `soil.ts:677-679` (source-verified).

## Enhancement pass summary

- WTC-01: corrected (scope widened to the flat wet base at both writers; heading typo WFPD -> WFPS).
- WTC-02: confirmed.
- WTC-03: confirmed.
- No new findings: the neighbouring source was re-read and the remaining wet-base/double-count issues reduce to WTC-01/WTC-02.
- Fix collisions: none with other reports; WTC-01 and WTC-02 both touch wetness folds but at different authorities (write vs settlement), and applying both keeps one persisted authority.
- Runtime not re-probed; all evidence is source-verified.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| WTC-01 | Medium | OPEN | Both writers still pass only `saturation` (`src/farmbench/engine/crop-operations.ts:1715-1722`, `src/farmbench/engine/crop-completion.ts:1187-1210`) though `compactionUplift` prefers `waterFilledPoreSpace` (`src/farmbench/engine/soil-grading.ts:107`); harvest settlement already passes live WFPS (`src/farmbench/engine/crop-completion-harvest.ts:731`). |
| WTC-02 | Low | OPEN | `soilGradingQualityFactor` still re-adds a machine-free `compactionUplift` wet uplift (`src/farmbench/engine/soil-grading.ts:536-543`) on top of the persisted compaction. |
| WTC-03 | Low | OPEN | The order gate still uses `field.trafficable \|\| trafficOverride` (`src/farmbench/tools/registry-work-orders.ts:653-657`) rather than `isTrafficable(field.soil)` (`src/farmbench/engine/soil.ts:677-679`). |
<!-- closure-pass:end -->
