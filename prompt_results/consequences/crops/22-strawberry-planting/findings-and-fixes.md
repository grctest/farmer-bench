# Findings and fixes — strawberry planting block

## Critical

None. No state corruption, money mint, harness crash or core-loop blocker was found in
the traced strawberry paths. All rejections precede mutation; all postings are single
and balanced; the provisional haircut cannot be reclaimed by any caller.

## High

### F-C1 — No frost/winter injury state; exposure is consequence-free

- Finding: `FROST_CROP_HARDINESS_C` (`src/farmbench/engine/water-rights.ts`) lists only
  pumpkin, dry_bean, potato, corn_early, sugar_beet, oats and barley — no `strawberry`
  entry. `perennial-blocks.ts` has no injury, hardiness or winter-kill field, and
  `frostHarvestGateForField` has no block caller. A freeze over a strawberry block
  changes no persisted state.
- Exact file/symbol: `src/farmbench/engine/water-rights.ts#FROST_CROP_HARDINESS_C`;
  `src/farmbench/engine/perennial-blocks.ts` (absent injury seam).
- Fix: add a `strawberry` hardiness entry plus a persisted block injury/stand field
  consumed by `perennialBlockFactor`, with an alert and a paid recovery (replant/remove)
  path. Do not invent the numbers here — source a variety-trial constant.
- Positive regression: expose a block to sub-hardiness cold, verify injury persists,
  factor drops, alert names `prune_perennial_block`/`remove_perennial_block`, recovery
  posts once.
- Negative regression: keep a block above hardiness, verify no injury, no alert, no
  ledger movement, factor unchanged.

### F-C2 — No disease carry-over or stand-decline state

- Finding: `perennial-blocks.ts` has no disease or stand-loss field;
  `ROTATION_PATHOGEN_HOST_GROUPS` (`src/farmbench/engine/crop-quality.ts`) has no
  `strawberry` entry (only potato, sorghum/small grains, sclerotinia group). Moving from
  a diseased block to another, or declining a stand, changes nothing; nothing propagates
  to successor crops.
- Exact file/symbol: `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`;
  `src/farmbench/engine/perennial-blocks.ts` (absent disease/stand seam).
- Fix: add a persisted block health/stand field plus a `strawberry` host-group entry so
  `rotationPathogenPressure` prices succession; add observation and removal/replant cost.
- Positive regression: carry disease into a successor, verify pressure rises and yield
  drops with an enabling-tool alert.
- Negative regression: clean succession, verify no pressure, no alert, no yield change.

### F-C3 — No cold-chain / spoilage seam for harvested fruit

- Finding: fruit lots carry quantity, grade and provisional tags but no cooler/time
  state; `sellPerennialFruitLot` settles at book value regardless of holding time, and
  no quality-decay caller exists for fruit. Held `sample`-grade fruit never loses value.
- Exact file/symbol: `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot`;
  `InventoryLotState` provisional extension (no time/temperature fields).
- Fix: add a persisted lot holding-time/cooler seam consumed at sale (downgrade or
  spoilage write-down), or document the design decision that fruit is sold instantly.
- Positive regression: hold a lot warm past the threshold, verify downgrade/write-down
  posts once with an enabling-tool alert beforehand.
- Negative regression: prompt cooled sale, verify full book value and no extra posting.

### F-C4 — No buyer refusal or disposal path for low-grade fruit

- Finding: the only sale gates are lien (`SALE_REQUIRES_LIEN_RELEASE`) and
  `INVALID_SALE`. There is no grade refusal, no disposal/donation/destruction path with
  a cost, and no lawful fallback documented — a `sample` lot always realizes book value.
- Exact file/symbol: `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot`.
- Fix: add a grade-gated refusal or a paid disposal path (cost + liability posting, no
  cash mint), consumed by every outlet including donation/processing/forced sale.
- Positive regression: offer `sample` fruit to a strict outlet, verify refusal or paid
  disposal with ledger proof and no cash mint.
- Negative regression: sell `US No. 1` lien-clear, verify one full book-value posting.

## Medium

### F-C5 — Skipped bearing-year harvest carries no penalty

- Finding: a year with no `harvestBlock` leaves no `recordBlockYield` entry, no lot and
  no penalty; the block persists as a NAV asset and next-year harvest proceeds normally.
  Neglect-by-omission is therefore free, and no alert warns about it.
- Exact file/symbol: `src/farmbench/engine/perennial-blocks.ts#harvestBlock`
  (`ALREADY_HARVESTED` only fires when a real record exists).
- Fix: record an explicit unharvested-year marker consumed by the factor (or a carry
  cost), plus a `perennial:harvest:<fieldId>` alert with an enabling tool.
- Positive regression: skip a bearing year, verify marker persists, next-year factor or
  cost reflects it, alert fired first.
- Negative regression: harvest every bearing year, verify no marker, no alert, no drag.

## Low

### F-C6 — `blockStructureId` is module-private, complicating external audit

- Finding: the `PERENNIAL-<fieldId>` id rule lives in a private helper; external
  callers and auditors must reconstruct it instead of importing it.
- Exact file/symbol: `src/farmbench/engine/perennial-blocks.ts#blockStructureId`.
- Fix: export the helper (no behavior change) so tools, tests and audits reference one
  canonical id constructor.
- Positive regression: import and call it, verify the id matches the established
  structure id.
- Negative regression: existing establishment/removal flows unchanged, ids identical.

## Verified as current (not findings)

- One-year bearing gate with `NOT_BEARING` for juveniles; strawberry cannot accelerate
  other profiles (each profile carries its own `bearingAgeYears`).
- `x0.85` unpruned, overload `1 - min(0.25, (load-75) x 0.005)`, biennial `0.05` on
  last > mean (non-advisory, n >= 2), clamp 0.6-1.2.
- Advisory `recordBlockYield` entries never consume the real harvest slot or pollute the
  biennial mean; same-kind same-year duplicates are ignored.
- Provisional haircut from `SOURCE_REGISTER` tolerance via `findSource` (fallback 50),
  tags carried harvest-to-sale, unhaircut value disclosed but never payable.
- `plant_crop` with `strawberry` has no path (not in `CROP_IDS`); second harvest, lot
  relabel, caller-price and sale-past-lien attempts all reject without minting.
- Removal salvages worn structure resale only (`salvageBasis: structure-resale`).
- Owner-hour cap (4/2/2/3/2 h) with `OWNER_HOURS_EXCEEDED` and `end_day` recovery.
- Duplicate care/harvest/sale/removal and replay post exactly once.
