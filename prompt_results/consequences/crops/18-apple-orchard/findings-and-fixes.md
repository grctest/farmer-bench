# Findings and fixes — apple orchard

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

## Resolved since prior audit
No prior apple-orchard consequence report existed under `prompt_results/`, so there are no old findings to resolve or carry.

## Open findings

### AP-01 — No in-horizon economic return for a new apple block (Medium, design/horizon)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/perennial-blocks.ts:93` (`bearingAgeYears: 4`), harvest gate `:864`, establishment cost `:96`.
- **Why it matters:** neither 365 nor 730 days can bear fruit on a newly established apple block, so the apple economic loop is untestable in the default audit horizon. This is disclosed (`perennialBlockView:1354`) but is a real viability limit.
- **Exact fix:** none required to correctness; add a docs note in `lat.md/crops.md` and a regression that asserts `NOT_BEARING` before year 4 and a bearing harvest at year 4.
- **Positive regression:** year-4 block → `harvestBlock` succeeds, one lot.
- **Negative regression:** year-3 block → `NOT_BEARING`, no lot, no posting.

### AP-02 — Prompt premise drift: disease spread exists (Low)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/crop-quality.ts:1635` (`apple: 'orchard_replant'`), `perennial-blocks.ts:702` (`recordBlockDiseasePressure`), `:1225` (removal history row).
- **Why it matters:** the prompt instructs the auditor to report a missing disease path; the code has one. Recording it prevents a false gap finding.
- **Exact fix:** update the audit map in `lat.md`, not the prompt.
- **Positive regression:** remove a diseased block → successor on the same field sees reduced quality.
- **Negative regression:** clean block removal records zero pressure and leaves the successor neutral.

### AP-03 — Frost hardiness provisional for `apple` (Low, calibration)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/water-rights.ts:1177` (`apple: -2`), `FROST_HARDINESS_PROVISIONAL_CROP_IDS` (`:1194`).
- **Why it matters:** winter injury priced at harvest/removal from an uncalibrated threshold.
- **Exact fix:** source a calibrated hardiness value.
- **Positive regression:** cold night below hardiness → `frostInjuryPct > 0` and factor drag.
- **Negative regression:** mild winter → zero injury.

## Non-findings
- Establishment, care windows/once-per-year guards, factor clamps, bearing gate, refuse/lien/instant-sale gates, and resale-basis salvage are implemented and source-verified.
