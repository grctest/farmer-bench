# Verification - Row-crop tractor (300 hp)

## Method

- Source-only audit: no app run, no dispatcher probe, no live model provider, no full test suite,
  no full check chain (batch re-run rules).
- Design docs: all non-test Markdown directly under `lat.md/`, plus root `README.md` and
  `CHANGELOG.md`.
- Recorded context: seed `rt300-audit-2026`, ruleset `realism_v1`, standard opening scenario,
  365-day horizon. No run executed.

## Evidence classes

| Class | Meaning |
|---|---|
| source-verified | Read from current `src/` with file:line. |
| source-derived arithmetic | Computed from current constants/formulas. |
| committed-artifact | Old report / changelog text (history only). |
| runtime-probed | Not used. |

## What was verified where

- Catalog: `src/farmbench/catalog/data/equipment.json`, `src/farmbench/catalog/equipment.ts`.
- Machinery mechanics: `src/farmbench/engine/machinery.ts` 190-2260.
- Night passes: `src/farmbench/engine/machinery-system.ts` 360-700, 1234-1500, 2380-2800.
- Acquisition/tools: `src/farmbench/engine/equipment-acquisition.ts`; `src/farmbench/tools/registry/machinery.ts`,
  `machinery-logistics.ts`, `machinery-repair.ts`, `machinery-auction.ts`.
- Fuel: `src/farmbench/engine/fuel-pricing.ts`.
- Scoring/invariants: `src/farmbench/engine/scoring.ts`; `src/farmbench/engine/state/invariants.ts`.

## Environment limitations

None observed.

## What could not be verified

- Runtime success of any tool path (not probed).
- Profitability of a played season (no run).
- A second season's actual replay (structural only).

## Reproducing the arithmetic

RT3-01: `16,000,000 x 0.58 = 9,280,000`; `9,280,000 x 0.5 x 0.75 = 3,480,000`.
RT3-05: service = `0.02 x 8,400,000 + 12,000 = 180,000`; condition 58 -> 100 adds
`16,000,000 x 0.42 = 6,720,000` to the appraisal numerator before factors.
