# Verification - Combine (used class 7)

## Method

- Source-only audit: no app run, no dispatcher probe, no live model provider, no full test suite,
  no full check chain (batch re-run rules).
- Design docs: all non-test Markdown directly under `lat.md/`, plus root `README.md` and
  `CHANGELOG.md`.
- Recorded context: seed `c7-audit-2026`, ruleset `realism_v1`, standard opening scenario,
  365-day horizon. No run executed.

## Evidence classes

| Class | Meaning |
|---|---|
| source-verified | Read from current `src/` with file:line. |
| source-derived arithmetic | Computed from current constants/formulas. |
| committed-artifact | Old report / changelog text (history only). |
| runtime-probed | Not used. |

## What was verified where

- Catalog and starting fleet: `src/farmbench/catalog/data/equipment.json`;
  `src/farmbench/engine/scenario.ts` 590-628.
- Machinery mechanics: `src/farmbench/engine/machinery.ts` 190-2260 (combine settings 1778-1853,
  unload 1865+).
- Night passes and combine loss: `src/farmbench/engine/machinery-system.ts` 360-700, 1521+,
  2380-2800.
- Harvest: `src/farmbench/engine/harvest.ts` 437-545; `crop-completion-harvest.ts` 858, 1423.
- Tools: `src/farmbench/tools/registry/machinery.ts`, `machinery-logistics.ts`,
  `machinery-repair.ts`, `machinery-auction.ts`.
- Scoring/invariants: `src/farmbench/engine/scoring.ts` 805-1010; `src/farmbench/engine/state/invariants.ts`.

## Environment limitations

None observed.

## What could not be verified

- Runtime success of any tool path (not probed).
- Profitability of a played season (no run).
- A second season's actual replay (structural only).

## Reproducing the arithmetic

C7-05: full-condition basis `5,500,000 x 100 / 60 = 9,166,667`; appraisal at 60 / 4100 h =
`9,166,667 x 0.6 x (1 - min(.6, .82) - min(.4, 4 x .05)) x 0.75`
= `5,500,000 x 0.2 x 0.75 = 825,000`.

C7-01: `9,500,000 x 0.58 = 5,510,000`; `x 0.5 x 0.75 = 2,066,250`.
C7-04: service = `0.02 x 4,987,500 + 12,000 = 111,750`; condition 58 -> 100 adds
`9,500,000 x 0.42 = 3,990,000` to the appraisal numerator.
