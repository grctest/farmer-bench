# Step 2 — Check for an existing owner

Step 2 of the extraction loop: before naming anything, search for an
already-named constant in the domain module or `lat.md/` docs and reuse it
instead of creating a duplicate. This step determines which findings are
"re-point at the owner" and which are genuinely "new local name".

## Owners found in source and docs

| Rule | Existing owner | Doc anchor | Bypass sites (Step 1) |
|---|---|---|---|
| Crop-year length | `core/calendar.ts:4` `DAYS_PER_CROP_YEAR = 365` | `lat.md/core-primitives#Calendar` | F-01: 15+ modules; same-file violations |
| Phases per day | `core/calendar.ts:6` `PHASES_PER_DAY = 4` | `lat.md/core-primitives#Calendar` | F-02: `input-market.ts` `* 4` |
| Ticks per crop year | `core/calendar.ts:8` `TICKS_PER_CROP_YEAR = 1460` | `lat.md/core-primitives#Calendar` | F-02: `events.ts`, `input-market.ts`, `dispatcher-scripted.ts`, `catalog/schemas.ts:550` |
| Zero-based absolute day | `core/calendar.ts:45` `absoluteRunDay` | `lat.md/simulation#Absolute day and horizons` | F-03: 4 zero-based sites (direct match) |
| Rainfall/tick-year (spatial) | `engine/spatial/grid-tick.ts:110` `GRID_TICKS_PER_YEAR = 1460` | `lat.md/spatial-internals#Level of detail` | **Duplicate owner** of the same frozen value (F-02) |
| Phase windows / round budgets | `engine/clock.ts:20` `PHASE_WINDOWS` | `lat.md/simulation#Phase clock` | None found — compliant |
| Canonical system order | `engine/tick.ts:18` `CANONICAL_SYSTEM_ORDER` | `lat.md/design-decisions#Comparability contracts` | None — compliant (frozen) |
| Night subsystem / hash order | `engine/finance-system.ts:75` `createFinanceSystem` | `lat.md/finance#Night settlement`, `lat.md/design-decisions#Hash order` | None — compliant (frozen) |
| RNG streams | `core/rng.ts:7` `RNG_STREAMS` | `lat.md/design-decisions#Determinism first` | None — compliant |
| Error codes | `core/errors.ts:14` `ERROR_CODES` | `lat.md/error-model#Error taxonomy` | None — compliant |
| Tool result codes | `tools/tool-codes.ts:23` `CANONICAL_TOOL_ERROR_CODES` | `lat.md/error-model#Tool result codes` | None — compliant |
| Apiary mite winter-risk | `engine/bees.ts:148` `WINTER_RISK_MITE_THRESHOLD = 0.25` | `lat.md/environmental-systems#Environmental readiness integration` | F-04: `bees.ts:653` re-inlines `0.25` (rule identity unproven — see caution) |
| Calibrated lender denial triggers | `engine/calibrated-finance.ts#CALIBRATED_LENDERS` | `lat.md/finance#Credit and debt` | F-05 cutoffs are a **different**, provisional four-tier rule — do not merge; name locally |
| Reference year horizon | `validity/gates.ts:10` `REFERENCE_CROP_YEAR_DAYS = DAYS_PER_CROP_YEAR` | `lat.md/validity-evidence#Baselines` | None — positive example |

## Decisions from this step

- **Re-point, do not invent (F-01, F-02, F-03 zero-based sites):** the owner
  exists in `core/calendar.ts`; call sites should import it. This includes the
  in-file violations in `calendar.ts` and `weather.ts`.
- **Alias rather than delete (F-02 duplicate):** `GRID_TICKS_PER_YEAR` is a
  published spatial symbol; redefine it as `TICKS_PER_CROP_YEAR` so one value
  has one authority while the local API survives — consistent with the scope
  guardrail against removing working code without proven modular replacement.
- **Do not merge (F-03 one-based sites, F-05):** the one-based absolute day is
  a distinct coordinate from `absoluteRunDay`; the `ratingFromSignals` cutoffs
  are provisional and distinct from `CALIBRATED_LENDERS`. Give each its own
  documented name rather than collapsing them into an existing symbol.
- **Verify before naming (F-04):** `WINTER_RISK_MITE_THRESHOLD` and the
  `apiaryAlerts` `0.25` may be the same rule or two different rules. The fix
  documents both branches: reference the owner only if proven identical,
  otherwise declare a second named constant with the same value.
- **New local names justified (F-05, F-06, F-07):** no owner exists; define in
  the owning module with Purpose/Owner/Sync comments.

## Caution from `CONTRIBUTING.md`

"No comment is ever deleted to 'clean up'" and "Do not invent calibrated
values; mark provisional data as `estimate`/`low`". Every proposed constant
therefore enriches rather than deletes the surrounding comment, and new names
for catalog-driven values are labelled provisional in their Sync line.
