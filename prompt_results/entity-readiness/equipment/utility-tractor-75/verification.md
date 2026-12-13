# Verification - Utility tractor (75 hp)

## Method

- Source-only audit of the current workspace: no app run, no dispatcher probe, no live model
  provider, no full test suite, no full check chain (batch re-run rules).
- Design docs: all non-test Markdown directly under `lat.md/` (machinery-labor, catalog,
  simulation, scheduler, weather, land-water, finance, finance-night, scoring, tool-catalog,
  tool-domains, tool-plumbing, core-primitives, state-model, invariants, tools), plus root
  `README.md` and `CHANGELOG.md`.
- Recorded context: seed `ut-audit-2026`, ruleset `realism_v1`, standard opening scenario,
  365-day horizon. No run executed.

## Evidence classes

| Class | Meaning |
|---|---|
| source-verified | Read from current `src/` with file:line. |
| source-derived arithmetic | Computed from current constants/formulas (e.g. NAV basis); proves a relation, not runtime success. |
| committed-artifact | Old report / changelog text (history only). |
| runtime-probed | Not used. |

## What was verified where

- Catalog identity and validation: `src/farmbench/catalog/data/equipment.json`,
  `src/farmbench/catalog/equipment.ts` 8-33, 88-304.
- Wear/fuel/service/repair/resale/auction: `src/farmbench/engine/machinery.ts` 190-2260.
- Night fleet pass, lay-up, cold exposure, service: `src/farmbench/engine/machinery-system.ts`
  360-700, 1234-1500, 2380-2800.
- Acquisition: `src/farmbench/engine/equipment-acquisition.ts` 1-120; tools
  `src/farmbench/tools/registry/machinery.ts` 655-1810, `machinery-logistics.ts`,
  `machinery-repair.ts`, `machinery-auction.ts`.
- Fuel: `src/farmbench/engine/fuel-pricing.ts` 10-60.
- Scoring/NAV: `src/farmbench/engine/scoring.ts` 814-1118.
- Invariants: `src/farmbench/engine/state/invariants.ts`.

## Environment limitations

None observed; every path used was readable.

## What could not be verified

- Runtime success of any tool path (not probed by rule).
- Profitability of a played season (no run).
- A second season's actual replay (structural only).

## Reproducing the arithmetic

UT-01: `resaleValueAtCondition = 2,800,000 x 58/100 = 1,624,000`;
`appraisalResaleCents = 1,624,000 x (1 - min(.6, 2000/5000) - min(.4, 2 x .05)) x (1 - 0.25)`
= `1,624,000 x 0.5 x 0.75 = 609,000`.

UT-05: service cost for a 1,470,000c machine = `29,400 + 12,000 = 41,400`;
condition 58 -> 100 raises the appraisal numerator by `2,800,000 x 0.42 = 1,176,000`
before the hours/age and haircut factors.
