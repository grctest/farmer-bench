# Soil-lab-latency farmer — audit report

Entity: soil-test turnaround, sampling conditions and nitrate credit deliver delayed, noisy
value rather than instant ground truth.

- Prompt: `prompts/extra-prompts/information/15-soil-lab-latency-farmer.md`
- Lens: soil information is delayed, noisy and value-bearing, observable and correct.
- Source root: `/workspace/farmer-bench/src/farmbench` (read-only audit).
- Fixed setup: `--seed 1`; 365-day horizon. **Runtime not re-probed** (source-only audit
  per `prompt_results/_rerun/RULES.md`); no dispatcher probe or model provider was run.

## Overall verdict

**ready-with-findings.** The delayed/noisy core is real and well-wired:

- `createSoilTestRecord` charges per composite and draws a seeded 1/2/3-business-day
  turnaround; `addSoilTestBusinessDays` skips weekends; `availableAt` is persisted and
  invariant-checked.
- `soilTestResultAvailable` gates every in-repo consumer of the nitrate credit and of the
  precision-grid IDW raster (get_soil_report, get_soil_status, fertilise_field, MRTN band,
  work-order N recommendation).
- Sampling conditions (recent fertilizer/manure, water, rainfall) double the sampling error
  in the reported analytes, and `interpolateSoilTestIdw` has a live caller for precision
  grid results.
- `settleSoilTestNitrateCredits` applies the credit once, after availability, on the Night
  path, and stamps the record so it cannot be applied twice.

The defects are in reachability and decision value:

1. The waterlogging warning can never fire from live state: WFPS is bounded by
   fieldCapacity/saturation (~0.5-0.58), below the 0.9 threshold.
2. `scout_field_visit` does not change sampling conditions; the prompt's way to vary them
   does not exist. Conditions change only through real farm actions (fertilizer, manure,
   irrigation, weather).
3. The nitrate credit is advisory: `fertilise_field` does not change its rate from it, and
   `get_soil_report` shows the potential credit, not the amount actually settled onto soil.
4. No fixed-seed evidence shows a credit changing a nitrogen decision.

## Documents

| File | Stage |
|---|---|
| [01-sampling-turnaround-availability.md](01-sampling-turnaround-availability.md) | Stages 1-3: sampling, turnaround, availability gate |
| [02-noisy-reading-and-idw.md](02-noisy-reading-and-idw.md) | Stages 4-5: noisy reading, IDW, credit timing |
| [03-credit-dating-and-decision.md](03-credit-dating-and-decision.md) | Stages 6-7: dating and decision |
| [04-evidence-and-settlement.md](04-evidence-and-settlement.md) | Stage 8: evidence and settlement |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and fixes |
| [verification.md](verification.md) | What was and was not verified |

Verdict scale: `ready` / `ready-with-findings` / `not-ready`.
