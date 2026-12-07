# Findings and fixes

Ranked by severity. All `source-verified` unless noted; no runtime probe.

## F-M1 (Medium) — `sprayDepositCell` is documented advisory-only but is called by the live grid tick

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts` (`:785-794`); `src/farmbench/engine/spatial/reserved-kernels.ts:109`; `src/farmbench/engine/spatial/kernels.ts#sprayDepositCell` (`:201`); doc claim at `lat.md/spatial-internals.md#Cell kernels`.
- **Why:** The knowledge graph states no live engine system calls `sprayDepositCell`, but the grid tick calls it unconditionally and writes `layers.sprayDeposit` and `layers.damage01`; the damage layer feeds `physicalQuality` and the accumulated crop quality. A kernel labelled advisory therefore has a settlement effect, and a reader trusting the doc would treat spray damage as inert.
- **Exact fix:** Either (a) correct the doc to say the grid tick uses `sprayDepositCell` and document its settlement path, or (b) if it is meant to be advisory, remove the calls at `grid-tick.ts:785-794` and the reserved-kernels path and keep the pure preview behind a quote tool. Prefer (a) if the damage is intended.
- **Positive regression scenario:** A spray deposit above label must reduce the field's physical quality in the grid tick, and `get_grid_status` must not be able to set it.
- **Negative regression scenario:** With no spray deposit, the damage layer and quality must be unchanged.

## F-M2 (Medium) — Proxy persona lanes manufacture their NAV delta from an injected lot value, not a priced seam

- **Severity:** Medium
- **Evidence class:** source-verified + committed-artifact
- **File/symbol:** `src/farmbench/validity/persona-lanes.ts#personaLotLane` (`:139-170`), `#directValueSeamProblems` (`:196-223`); committed proxy entries in `docs/reference/scripted-year-baseline.json` (~1437-1497).
- **Why:** Each `proxy: true` lane seeds `CF-PERSONA-LOT` with a caller-chosen `valueCents` (careful 120,000 vs control 30,000 in the first lane) and runs only `end_phase`. The measured careful-minus-control NAV delta is therefore the injected value difference, not a consequence of `herd.gainPerKgFeed`, `livestock.welfareBand` or any named seam. The seam gate checks the seam string and step args but never the transform, so it passes.
- **Exact fix:** Make the transform seed a state-derived input (herd head/condition, machine condition, field stand) instead of `valueCents`, and add a real tool step that prices the seam. Add a gate assertion: a `proxy: true` lane whose steps are all non-settling (`end_phase`) must have a zero measured delta.
- **Positive regression scenario:** For a proxy lane with only `end_phase`, the measured NAV delta must be 0; for a lane with a real settlement step, the delta must move only through that tool.
- **Negative regression scenario:** The committed proxy flags and artifact shape must remain valid.

## F-L1 (Low) — `standaloneSurplus.meteredKwh` is an unmetered projection

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/operations.ts:880-887`.
- **Why:** The field is named `meteredKwh` but holds `standalonePowerSurplusKwh`, a projection; the actual meter is `power.exportMeterKwh`. An agent may believe the surplus is already metered and settleable.
- **Exact fix:** Rename to `projectedSurplusKwh` (or add `meteredKwh: power.exportMeterKwh`) and keep `enablingTool: settle_power_export` only for the metered figure.
- **Positive regression scenario:** The status must show the projection separately from the meter reading.
- **Negative regression scenario:** A farm with no export meter must show zero metered kWh.

## F-L2 (Low) — Stale horizon comment on the persona-lane constant

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/validity/persona-lanes.ts:40-41`.
- **Why:** The comment says "one full crop year" but `PERSONA_LANE_HORIZON_DAYS` is `90`.
- **Exact fix:** Change the comment to "90-day horizon" or set the constant to 365 if a full year is intended.
- **Positive regression scenario:** The documented horizon must equal the constant.
- **Negative regression scenario:** None.
