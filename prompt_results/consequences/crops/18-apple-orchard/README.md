# Consequence audit — apple orchard block

Static, source-first audit of what follows neglected, delayed, mistimed or unfinished care of one
`apple` perennial block (`PERENNIAL_PROFILES.apple`). Re-derived 2026-12-29 from the current tree.

## Scope

- Engine entity: `apple` in `PERENNIAL_PROFILES` (`src/farmbench/engine/perennial-blocks.ts`); the
  block lives on `field.perennialBlock`; the NAV structure id is `PERENNIAL-<fieldId>`; the fruit
  lot id is `FRUIT-<fieldId>-<year>`.
- `apple` is **not** in `CROP_IDS` (`src/farmbench/catalog/schemas.ts#CROP_IDS`, 17 annual/flower
  ids). No annual apple crop id, planting path or catalog quote is invented.
- Public surface: `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`,
  `harvest_perennial_block`, `sell_perennial_fruit`, `record_block_yield`,
  `remove_perennial_block`, `get_perennial_profiles`, `get_perennial_status`.
- Coupling only (not separately audited): shared cash, shared owner-hour counter, structures NAV,
  liens, field history, post-harvest lines, donation and forced-sale outlets.

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` |
| Opening scenario | `src/farmbench/engine/scenario.ts`: field `F-001`, 40 ac, no block, cash `10,000,000¢` (`STARTING_CASH_CENTS`) |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days default; 730 days for year-boundary claims; bearing is source-derived only (first admissible apple harvest is `yearIndex 3`, absolute run day 1,095, i.e. day 1,096 of a run) |
| Realism variant | `realism_v1` referenced for the frost/microclimate seam; not separately prompted |
| Repeat seeds | 2 and 3 required by the contract; **not executed** (no probe was authorized) |
| Runtime probing | **Not re-probed.** No fixed-seed public-dispatcher probe was authorized or executed; no tests, lint, typecheck, `lat check`, full check chain or live provider was run |

## Evidence classes

| Class | Use in this report |
|---|---|
| **source-verified** | current `src/farmbench/**` read with its live caller chain |
| **committed-artifact** | committed generated tool reference (`docs/reference/tools/field-work-21.json`) and catalog JSON (`catalog/data/labour/labour.json`, `owner_operator.max_hours_per_day: 12`) |
| **runtime-probed** | none — no probe was authorized or run |
| **historical** | prior `prompt_results/consequences/crops/18-apple-orchard/` (2026-12-28) and `prompt_results/consequences/crops/apple-orchard/` used only as leads and re-checked against current source |

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** The lifecycle is live and tool-driven: establishment
  posts capital and a NAV structure, pruning and thinning post paid care under a shared 12 h/day
  owner-hour cap, harvest enforces a four-crop-year bearing gate plus a frost gate and mints one
  value-bearing fruit lot, sale settles at book value once, refused `sample` lots exit through the
  paid 2,500¢ disposal, and removal releases the worn structure at its resale basis. Still open or
  partial: (a) a post-harvest line can relabel a refused `sample` apple lot as grade `A` at a
  premium and `sell_perennial_fruit` then settles it (C1); (b) the default opening cannot afford a
  block and there is no partial-acre path (C2); (c) the skipped-harvest marker and block disease
  pressure have no live writer (C6, C7); (d) the bearing age counts the establishment year and the
  run horizon is a hard-coded 1 year (C4, C5); (e) the 900 chill hours, the 0.25 overload cap and
  any natural crop-load rise have no live consumer (C8, C9); (f) a refused lot is still carried at
  full inventory NAV (C10) and donation/processing paths can destroy a pledged refused lot before
  the lien guard (C16); (g) the 2026-12-28 findings C3, C11–C15 remain open or partial.
- **Economic result: not viable inside the scored 365-day horizon.** Apple bears from crop-year
  index `establishedYearIndex + 3`, so no apple lot exists in a 365-day run and even a 730-day run
  (or a 1,095-day run, whose last day is absolute day 1,094) cannot reach the first admissible
  harvest day (absolute day 1,095). On the only opening field (40 ac) establishment costs
  `40 × 1,800,000 = 72,000,000¢` against `10,000,000¢` cash, so the default scenario cannot
  establish at all. At bearing, 40 ac has a nominal `40 × 20,000 lb × 45¢ = 36,000,000¢` per
  year (max 43,200,000¢ at the 1.2 clamp; a nominal age-4 factor gives 33,012,000¢), from which
  24,000¢/ac prune + 32,000¢/ac thin = 2,240,000¢/year is deducted, against 72,000,000¢ of
  capital: `paybackYears = ceil(1,800,000 / 900,000) = 2`
  bearing years after reaching bearing.

## Coverage caveats

- No runtime probe; every numeric example is exact source arithmetic with the seeded noise term
  carried as `0.97 + noise × 0.03`, `noise ∈ [0,1)`.
- Seeds 2 and 3 were not executed. The only seed-dependent term in `perennialBlockFactor` is that
  noise, which is too narrow to move the grade examples used here across their thresholds.
- `realism_v1` microclimate seams were not exercised.
- A funded establishment and a bearing apple harvest are impossible in the default scenario; those
  pathways are source-derived only and cannot be observed in a 365- or 730-day run.
- Full trace tuples are in `gate-01`…`gate-10`; scenarios in `causal-chain-matrix.md`; findings in
  `findings-and-fixes.md`; anchor evidence in `verification.md`.
