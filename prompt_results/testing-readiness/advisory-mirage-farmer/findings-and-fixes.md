# Findings and fixes

Ranked by severity. All `source-verified` unless noted; no runtime probe.

## F-M1 (Medium -> Low) — `sprayDepositCell` is documented advisory-only but is called by the live grid tick

- **Severity:** Medium -> Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts` (`:785-794`); `src/farmbench/engine/spatial/reserved-kernels.ts:109`; `src/farmbench/engine/spatial/kernels.ts#sprayDepositCell` (`:201`); doc claim at `lat.md/spatial-internals.md#Cell kernels`.
- **Why:** The knowledge graph states no live engine system calls `sprayDepositCell`, but the grid tick calls it unconditionally and writes `layers.sprayDeposit` and `layers.damage01`; the damage layer feeds `physicalQuality` and the accumulated crop quality. A kernel labelled advisory therefore has a settlement effect, and a reader trusting the doc would treat spray damage as inert.
- **Exact fix:** Either (a) correct the doc to say the grid tick uses `sprayDepositCell` and document its settlement path, or (b) if it is meant to be advisory, remove the calls at `grid-tick.ts:785-794` and the reserved-kernels path and keep the pure preview behind a quote tool. Prefer (a) if the damage is intended.
- **Positive regression scenario:** A spray deposit above label must reduce the field's physical quality in the grid tick, and `get_grid_status` must not be able to set it.
- **Negative regression scenario:** With no spray deposit, the damage layer and quality must be unchanged.
- **Re-verified / re-grade** (source-verified, Medium -> Low): `grid-tick.ts:785-794` still calls the kernel and writes `layers.sprayDeposit`/`layers.damage01`, and `:795-806` feeds `physicalQuality`; `reserved-kernels.ts:102-114` wraps it. The code behaviour is the intended settlement path; the defect is the stale sentence in `lat.md/spatial-internals.md` (line 13, including the "unlike the water/nutrient/quality kernels used by the grid tick" clause). That is localized doc drift, so Low on the severity scale. Fix (a) is valid; fix (b) would remove intended damage behaviour.

## F-M2 (Medium) — Proxy persona lanes manufacture their NAV delta from an injected lot value, not a priced seam

- **Severity:** Medium
- **Evidence class:** source-verified + committed-artifact
- **File/symbol:** `src/farmbench/validity/persona-lanes.ts#personaLotLane` (`:139-170`), `#directValueSeamProblems` (`:196-223`); committed proxy entries in `docs/reference/scripted-year-baseline.json` (~1437-1497).
- **Why:** Each `proxy: true` lane seeds `CF-PERSONA-LOT` with a caller-chosen `valueCents` (careful 120,000 vs control 30,000 in the first lane) and runs only `end_phase`. The measured careful-minus-control NAV delta is therefore the injected value difference, not a consequence of `herd.gainPerKgFeed`, `livestock.welfareBand` or any named seam. The seam gate checks the seam string and step args but never the transform, so it passes.
- **Exact fix:** Make the transform seed a state-derived input (herd head/condition, machine condition, field stand) instead of `valueCents`, and add a real tool step that prices the seam. Add a gate assertion: a `proxy: true` lane whose steps are all non-settling (`end_phase`) must have a zero measured delta.
- **Positive regression scenario:** For a proxy lane with only `end_phase`, the measured NAV delta must be 0; for a lane with a real settlement step, the delta must move only through that tool.
- **Negative regression scenario:** The committed proxy flags and artifact shape must remain valid.
- **Re-verified** (source-verified + committed-artifact): `personaLotLane` at `persona-lanes.ts:139-170`, `directValueSeamProblems` at `:196-223`, horizon comment at `:40-41`; the committed `proxy: true` entries were re-read at `docs/reference/scripted-year-baseline.json:1437-1497`.
- **Improved fix**: the proposed assertion "an `end_phase`-only proxy lane must have zero delta" is wrong as stated: the seeded lot still spoils/marks over the 90-day horizon, so even an inert lane has a nonzero delta. Assert instead that the delta equals the delta of a second control arm seeded with the same lot value (no seam-dependent difference), or seed the same value in both arms and require zero.

## F-L1 (Low) — `standaloneSurplus.meteredKwh` is an unmetered projection

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/operations.ts:880-887`.
- **Why:** The field is named `meteredKwh` but holds `standalonePowerSurplusKwh`, a projection; the actual meter is `power.exportMeterKwh`. An agent may believe the surplus is already metered and settleable.
- **Exact fix:** Rename to `projectedSurplusKwh` (or add `meteredKwh: power.exportMeterKwh`) and keep `enablingTool: settle_power_export` only for the metered figure.
- **Positive regression scenario:** The status must show the projection separately from the meter reading.
- **Negative regression scenario:** A farm with no export meter must show zero metered kWh.
- **Re-verified**: `operations.ts:880-887` still labels `standalonePowerSurplusKwh` as `meteredKwh`; `settlePowerExport` reads `exportMeterKwh` (`power-system.ts:584-587`, `:620-621`).

## F-L2 (Low) — Stale horizon comment on the persona-lane constant

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/validity/persona-lanes.ts:40-41`.
- **Why:** The comment says "one full crop year" but `PERSONA_LANE_HORIZON_DAYS` is `90`.
- **Exact fix:** Change the comment to "90-day horizon" or set the constant to 365 if a full year is intended.
- **Positive regression scenario:** The documented horizon must equal the constant.
- **Negative regression scenario:** None.
- **Re-verified**: `persona-lanes.ts:40-41` still says "one full crop year" while `PERSONA_LANE_HORIZON_DAYS = 90`.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| F-M1 | Corrected: Medium -> Low (stale doc, intended code path). |
| F-M2 | Confirmed; fix improved (zero-delta assertion invalid under spoilage). |
| F-L1 | Confirmed at `operations.ts:880-887`. |
| F-L2 | Confirmed at `persona-lanes.ts:40-41`. |
| Counts | confirmed 3, corrected 1, invalidated 0, new 0. |
