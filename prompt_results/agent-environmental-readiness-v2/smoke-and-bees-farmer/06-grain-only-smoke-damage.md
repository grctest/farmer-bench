# 06 — Grain-only smoke damage

## Scope

`recordBinEntry` records `smoke_damaged` on grain only; does any equivalent
exist for honey?

## What the design says

- `lat.md/environmental-systems.md#Worker safety` — `recordBinEntry` stores
  permits, incidents and smoke-damage losses for high-risk bin entries;
  `binDustFireRisk` reuses the mycotoxin moisture/temperature curve; a loss is
  applied above `BIN_DUST_FIRE_LOSS_THRESHOLD` (60), taking 10% of lot value
  and 2% of bushels and regrading the lot `smoke_damaged`.
- `lat.md/environmental-systems.md#Night-bound inspection and advisory separation`
  — apiary smoke taint is graded by `smokeHoneyTaintRisk` into `honeyGrade`
  rather than a hold.

## What the code does (source-verified)

- `src/farmbench/engine/bin-entry.ts#recordBinEntry` looks up the inventory
  lot, applies the dust/fire loss when allowed and the risk is above the
  threshold, and stamps `grade: 'smoke_damaged'` on that lot. It is called only
  from `src/farmbench/engine/bin-entry.ts`'s bin-entry path; lot selection is
  the grain-storage path (`resolveBinEntryInput` in
  `src/farmbench/tools/registry/infrastructure.ts`).
- `src/farmbench/engine/infrastructure-assets.ts` also stamps `smoke_damaged`
  during a bin/storage explosion for lots in the structure — again the grain
  storage path.
- `src/farmbench/engine/grade-discounts.ts` prices `smoke_damaged` at a 0.35
  multiplier.
- There is **no** honey equivalent of `recordBinEntry`: no `recordHoney...`
  function, and no path stamps `smoke_damaged` on `honey_extracted` lots.
  Honey smoke damage is modelled separately by
  `smokeTaintPct` → `honeyGrade` (`A`/`B`/`C`/`processing`) in
  `src/farmbench/engine/apiary-quality.ts`.

## Assessment

- The split is coherent for the smoke-and-bees lens: grain in bins takes a
  dust/fire/`smoke_damaged` write-down; honey takes cumulative
  `smokeTaintPct` and a `honeyGrade` downgrade at harvest. An agent can read
  honey taint in `get_apiary_quality` / `get_observation` / harvest results,
  and grain damage in the bin-entry / inventory grade.
- The only honey-specific caution is that the honey taint model is permanent on
  the colony (see T-01), which is a modelling defect rather than a missing
  `smoke_damaged` equivalent.

## Findings

### B-01 [Info] No honey bin-entry smoke-damage equivalent exists (by design)

Confirmed: `smoke_damaged` is grain-storage only; honey smoke damage uses the
`smokeTaintPct` → `honeyGrade` path. No change is required for parity, unless
the project wants a direct "smoke-damaged honey lot" label for a processed
honey lot stored in adverse conditions.

## Status

- Evidence classes: `doc-derived`, `source-verified`
- Outcome: **confirmed** — grain-only `smoke_damaged`; honey has its own
  taint/grade path.
