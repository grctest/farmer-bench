# Acreage tolerance

**Verdict: guarded at settlement; the filed value itself is caller-supplied.**

## Intent

`lat.md/information-programs.md#Programs` publishes the FSA acreage spot check and 5% tolerance; prompt §3.1 requires `acreageSpotCheck` and `FSA_ACREAGE_SPOT_TOLERANCE_PCT` to reject outside-tolerance filings.

## Reality (source-verified)

- `src/farmbench/engine/programs.ts:674` — `FSA_ACREAGE_SPOT_TOLERANCE_PCT = 5`.
- `src/farmbench/engine/programs.ts:1399-1447` — `acreageSpotCheck({filedAcres, plantedAcres, tolerancePct})` fails when planted <= 0 (`PLANTED_ACRES_MISMATCH`), computes `variancePct = round(|filed−planted|/planted*10000)/100`, passes when <= tolerance, otherwise returns `FILED_EXCEEDS_PLANTED` for over-filing.
- `src/farmbench/engine/programs.ts:870-897` — `fsaPlantedAcresForCrop(state, crop, yearIndex)` derives comparison acres from live `field.cropStand` acres, then filed field history, then `state.programs.baseAcres` — never from the caller.
- `src/farmbench/engine/programs.ts:1260-1283` — FSA settlement calls `acreageSpotCheck` and emits `ACREAGE_SPOT_CHECK_FAILED` notice, withholding payment when it fails.
- `src/farmbench/tools/registry/programs.ts:623-646,721-745` — `apply_grant(programId:'arc_plc', answers.filedAcres)` writes a caller-supplied `filedAcres` into `acreageReportKey(...)` state.

## Observed

Source-verified only. An inflated filing is accepted into state, but the settlement spot check compares it against planted acres from fields/history and fails closed — so no self-attested payment.

## Classification

**Guarded** for payment integrity. Design note: the filing is caller-written, so the honesty of the *observed* filed acreage (e.g. `get_programs`) depends on the agent; recorded as a Design item in `findings-and-fixes.md`.
