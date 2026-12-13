# Findings and fixes

Ranked by severity. All `source-verified` (F-M1 also `committed-artifact`); no runtime probe.

## F-M1 (Medium) — Proxy persona lanes manufacture their delta from an injected lot value, not a priced seam

- **Severity:** Medium
- **Evidence class:** source-verified + committed-artifact
- **File/symbol:** `src/farmbench/validity/persona-lanes.ts#personaLotLane` (`:139-170`), `#directValueSeamProblems` (`:197-223`); committed proxy entries in `docs/reference/scripted-year-baseline.json` (`:1437-1497`).
- **Why:** each `proxy: true` lane seeds `CF-PERSONA-LOT` with an arm-dependent `valueCents` (e.g. 120,000 vs 30,000) and runs only `end_phase`. The measured careful-minus-control delta is therefore the injected value difference, not a consequence of `herd.gainPerKgFeed`, `livestock.welfareBand` or any named seam. The gate checks the seam string and step args but never the transform, so it passes.
- **Exact fix:** make the transform seed a state-derived input (herd head/condition, machine condition, field stand) instead of `valueCents`, and add a real tool step that prices the seam. Add a gate assertion that two arms seeded with the same lot value produce a zero seam-dependent difference (the lot still spoils over the horizon, so a raw zero-delta assertion would be wrong).
- **Positive regression scenario:** for a proxy lane whose arms seed the same value, the measured delta must be zero; for a lane with a real settlement step, the delta must move only through that tool.
- **Negative regression scenario:** the committed proxy flags and artifact shape must remain valid.

## F-L1 (Low) — `get_power_status` labels a projection as `meteredKwh`

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/operations.ts:930-939`.
- **Why:** the field is named `meteredKwh` but holds `standalonePowerSurplusKwh(state, generatedKwh)`, a capacity-capped projection of a caller figure; the real meter is `power.exportMeterKwh`. The adjacent `enablingTool: 'settle_power_export'` makes the projection look settleable, while `settlePowerExport` reads only the meter (`src/farmbench/engine/power-system.ts:634-740`).
- **Exact fix:** rename to `projectedSurplusKwh` (or add a separate `meteredKwh: power.exportMeterKwh`) and attach `enablingTool` only to the metered figure.
- **Positive regression scenario:** the status must show the projection separately from the meter reading.
- **Negative regression scenario:** a farm with no export meter must show zero metered kWh.

## F-L2 (Low) — The spatial doc says `sprayDepositCell` has no live caller, but the grid tick calls it

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `lat.md/spatial-internals.md#Cell kernels` (line 13); `src/farmbench/engine/spatial/grid-tick.ts:858-876`; `src/farmbench/engine/spatial/reserved-kernels.ts:102-114`.
- **Why:** the knowledge graph states the kernel "is advisory-only — no live engine system calls it, unlike the water/nutrient/quality kernels used by the grid tick", but the grid tick calls it unconditionally, writes `layers.sprayDeposit`/`layers.damage01`, and folds `physicalQuality` from `damage01`. A reader trusting the doc would treat spray damage as inert. The code path is intended damage; the doc is stale.
- **Exact fix:** update the doc sentence to say the grid tick consumes `sprayDepositCell` for tissue damage and name the settlement path (`layers.damage01` → `physicalQuality` → accumulated crop quality). If advisory-only was intended instead, remove the grid-tick calls and keep the kernel behind a preview tool.
- **Positive regression scenario:** an above-label spray deposit must lower the field's physical quality in the grid tick, and `get_grid_status` must not be able to set it.
- **Negative regression scenario:** with no spray deposit, the damage layer and quality must be unchanged.

## F-L3 (Low) — Stale horizon comment on the persona-lane constant

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/validity/persona-lanes.ts:40-44`.
- **Why:** the comment says "Default horizon of a persona lane: one full crop year" while `PERSONA_LANE_HORIZON_DAYS` is `90`.
- **Exact fix:** change the comment to "90-day horizon" or set the constant to 365 if a full year is intended.
- **Positive regression scenario:** the documented horizon must equal the constant.
- **Negative regression scenario:** none.

## Summary

Counts: Critical 0 · High 0 · Medium 1 · Low 3. All findings source-verified; none runtime-probed.
