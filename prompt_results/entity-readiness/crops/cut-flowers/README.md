# `cut_flowers` — FarmBench individual-entity readiness audit

- Entity: `cut_flowers` ("Cut flowers — repeat-cut bouquet flowers"; the shipped catalog
  `name` is currently `"Annual cut flowers (mixed bedding)"` — see CF-A8).
- Prompt: `prompts/plan-prompt/crops-16-cut-flowers.md`.
- Method: source-verified audit of the **current** tree. Prior report files in this
  folder were read as historical leads only and are superseded by this run.
- Persona record: fixed seed `1`, ruleset `realism_v1`, canonical opening `standard`,
  horizon `365` days. No live provider, no fixed-seed dispatcher probe (operator
  forbids tests and live model calls). Runtime behaviour was **not re-probed**.

## Overall verdict

**Partially functional.**

- **Technical support:** the loop is substantially live end to end — catalog identity
  and seed/plug SKU, Celsius `per_cut` GDD and a `flowering` cut gate, four cut windows,
  a crop-scoped flower cutter with a hard machine crop-scope check, per-cut nutrient
  debit, integer bunch lots with persisted florist grade, a graded bunch-only sale
  surface, a bunch-denominated cooler with nightly vase-life decay, and cut-ledger
  invariants all have live callers. Two material qualification/observability gaps
  remain: the advertised `cut_flowers` work-order operation and `flower_cutter` crew
  specialty have **no live work-order caller** (CF-A1), and the cut windows are not
  disclosed by the tool surface (CF-A4). Rain damage at cut is hardwired to zero
  (CF-A3) and the cooler capacity gate is not applied at cut booking (CF-A7).
- **Economic viability: not established.** The dedicated `settle_florist_demand`
  florist settlement is capped at `120–480` bunches per crop year, and the direct
  florist channel plus cooler are each capped at `2,400` bunches, against a catalog
  ceiling of `12,000 bunch/ac` (CF-A2). No fixed-seed 365-day flower run was probed,
  so neither technical success nor profitability is claimed as runtime-proven.

## Stage index (section 3)

Each stage has its own document with an evidence matrix and the full trace.

| # | Stage | Result | Document |
|---|-------|--------|----------|
| 1 | Identity, catalog and discovery | fully functional | [stage-01.md](stage-01.md) |
| 2 | Site and soil: best/worst ground | fully functional | [stage-02.md](stage-02.md) |
| 3 | Nutrition across four cuts | fully functional | [stage-03.md](stage-03.md) |
| 4 | Weather, Celsius GDD, flowering gate | partially functional | [stage-04.md](stage-04.md) |
| 5 | Management practices | partially functional | [stage-05.md](stage-05.md) |
| 6 | Planting calendar | partially functional | [stage-06.md](stage-06.md) |
| 7 | Growth and four-cut stand | fully functional | [stage-07.md](stage-07.md) |
| 8 | Cut timing | partially functional | [stage-08.md](stage-08.md) |
| 9 | Cut execution, bunch units, grading | fully functional | [stage-09.md](stage-09.md) |
| 10 | Sale economics by florist grade | partially functional | [stage-10.md](stage-10.md) |
| 11 | Cold chain | fully functional | [stage-11.md](stage-11.md) |
| 12 | Unsellable and failed output | fully functional | [stage-12.md](stage-12.md) |
| 13 | Profit and repeatability | not verifiable | [stage-13.md](stage-13.md) |

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 2 | CF-A1, CF-A2 |
| Medium | 3 | CF-A3, CF-A4, CF-A5 |
| Low | 3 | CF-A6, CF-A7, CF-A8 |

## Entity anchors (source-verified)

- `src/farmbench/catalog/schemas.ts#CROP_IDS` includes `cut_flowers` (line 60);
  `#FLOWER_CROP_IDS = ['cut_flowers','sunflower_flowers']` (line 69).
- `src/farmbench/catalog/data/crops/cut_flowers.json`: `expected_cuts_per_year: 4`,
  `maturity_stage: flowering`, four month-day windows [6,7,8,9],
  `gdd.basis: per_cut`, base 5 C / upper 30 C / 650 C-days, 45,000 seeds/ac,
  0.82 final-stand fraction, 12,000 bunch/ac ceiling, 650 c/bunch, N reference 130 lb/ac.
- `src/farmbench/engine/flower-contract.ts#FLOWER_SALE_UNIT='bunch'`,
  `#FLOWER_GRADES=[florist_a,florist_b,florist_c,cull]`, `#flowerHarvestReady`.
- `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` florist haircuts 0/0.08/0.22/0.65.
- `src/farmbench/engine/flower-enterprise.ts#FLORIST_DEMAND_MIN_BUNCHES=120`,
  `#FLORIST_DEMAND_MAX_BUNCHES=480`.
