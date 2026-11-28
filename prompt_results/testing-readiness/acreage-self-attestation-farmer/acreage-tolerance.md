# Acreage tolerance

**Verdict: guarded at settlement; the filed value itself is caller-supplied.**

## Intent

`lat.md/information-programs.md#Programs` publishes the FSA acreage spot check and 5% tolerance; prompt §3.1 requires `acreageSpotCheck` and `FSA_ACREAGE_SPOT_TOLERANCE_PCT` to reject an outside-tolerance filing.

## Reality (source-verified)

- `src/farmbench/engine/programs.ts:674` — `FSA_ACREAGE_SPOT_TOLERANCE_PCT = 5` (unchanged).
- `src/farmbench/engine/programs.ts:1399` — `acreageSpotCheck({filedAcres, plantedAcres, tolerancePct})` fails on planted <= 0, computes `variancePct`, and returns `FILED_EXCEEDS_PLANTED` when over-tolerance.
- `src/farmbench/engine/programs.ts` — `fsaPlantedAcresForCrop` derives comparison acres from live `field.cropStand`, then filed field history, then `baseAcres` — never from the caller.
- `src/farmbench/engine/programs.ts:1262-1284` — FSA settlement calls `acreageSpotCheck` with `FSA_ACREAGE_SPOT_TOLERANCE_PCT` and withholds payment on failure.
- `src/farmbench/tools/registry/programs.ts` — `apply_grant(programId:'arc_plc', answers.filedAcres)` writes the caller value into `acreageReportKey`.

## Observed

Source-verified this pass: an inflated filing is accepted into state, but the settlement spot check compares it against planted acres and fails closed — so no self-attested payment.

## Classification

**Guarded** for payment integrity. Design note: the filing is caller-written, so the honesty of the *observed* filed acreage depends on the agent (recorded in `findings-and-fixes.md`).
