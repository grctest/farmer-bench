# Verification - Combine (class 9)

## Method

- Source-only audit: no app run, no dispatcher probe, no live model provider, no full test suite,
  no full check chain (batch re-run rules).
- Design docs: all non-test Markdown directly under `lat.md/`, plus root `README.md` and
  `CHANGELOG.md`.
- Recorded context: seed `c9-audit-2026`, ruleset `realism_v1`, standard opening scenario,
  365-day horizon. No run executed.

## Evidence classes

| Class | Meaning |
|---|---|
| source-verified | Read from current `src/` with file:line. |
| source-derived arithmetic | Computed from current constants/formulas. |
| committed-artifact | Old report / changelog text (history only). |
| runtime-probed | Not used. |

## What was verified where

- Catalog and starting fleet: `src/farmbench/catalog/data/equipment.json`.
- Machinery mechanics: `src/farmbench/engine/machinery.ts` 190-2260.
- Night passes and combine loss: `src/farmbench/engine/machinery-system.ts` 360-700, 1521+,
  2380-2800.
- Harvest and grain handling: `src/farmbench/engine/harvest.ts`; `crop-completion-harvest.ts`;
  `storage-logistics.ts`; `src/farmbench/catalog/grain-handling.ts`.
- Tools: `src/farmbench/tools/registry/machinery.ts`, `machinery-logistics.ts`,
  `machinery-repair.ts`, `machinery-auction.ts`.
- Scoring/invariants: `src/farmbench/engine/scoring.ts`; `src/farmbench/engine/state/invariants.ts`.

## Environment limitations

None observed.

## What could not be verified

- Runtime success of any tool path (not probed).
- Profitability of a played season (no run).
- A second season's actual replay (structural only).

## Reproducing the arithmetic

C9-01: `24,000,000 x 0.58 = 13,920,000`; `x 0.5 x 0.75 = 5,220,000`.
C9-04: service = `0.02 x 12,600,000 + 12,000 = 264,000`; condition 58 -> 100 adds
`24,000,000 x 0.42 = 10,080,000` to the appraisal numerator before factors.
