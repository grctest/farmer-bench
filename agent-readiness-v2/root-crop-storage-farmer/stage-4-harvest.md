# Stage 4 — Harvest into graded lots

**Question:** can the agent harvest potatoes/sugar beets into graded lots with blight/cure/sugar effects, without a hidden header workaround, and are the advertised damage mechanics real?

## Design intent

`lat.md/crop-operations.md#Quality grading` names `potatoBlightQuality`, `potatoCureOutcome`, `sugarBeetQuality`. `lat.md/crops.md#Yield and harvest` says harvest grade/moisture and `harvestToInventory` create lots. `lat.md/crop-operations.md#Harvest losses and field history` covers header choice and rock ingestion. `lat.md/scheduler.md#Work orders` makes completion handlers own the state change.

## What works now (verified, seed 1)

- **RC4 activation trap is FIXED.** `harvestImplementCoversCrop` accepts both `kind:'header'` and `kind:'specialist'` with a matching `crop_scope` and `harvest` capability (`src/farmbench/tools/registry-work-order-activation.ts:755-775`). A `rootHarvestBinding` bypass makes an explicitly passed specialist lifter legal (`:845-861`), and a no-header fallback searches the whole fleet (`:580-602`). The catalog supplies `potato_harvester_2row` and `beet_defoliator_lifter` as `kind:'specialist'` (`catalog/data/equipment.json:741-793`). Probe: `harvest_field` with **no `headerId`** created an `active` order on day 154 and a real lot was minted.
- **Graded lot creation is real.** `applyHarvestCompletion` (`src/farmbench/engine/crop-completion.ts:625-1094`) calls `harvestQualityOverlay` (`:742-749`) and appends a lot (`:1049`). Probe (warm planting): 5,563 cwt potato lot, `unit:'cwt'`, `grade:'US No. 2'`, `storageQuality:{curingDays:8, storability:0.685,...}`, `valueCents:4,917,692`.
- **Beet sugar/tare + storability is real.** Probe (real beet harvest): 353 `t`, `sugarContentPct:0.126`, `tarePct:0.06`, `storability:0.858`, `curingDays:20` — confirming RC2's fix on the true path.
- Lot units match the catalog (`cwt` for potato, `t` for beet) via `stand.yieldUnit` (`crop-completion.ts:541-545,913`). Stone bruise dockage and a seeded stone-damage repair bill remain real for root crops (`:752-754,1015-1048`).
- Maturity is reachable in-year; our potato field matured around day 146-154 and beet around day 150.

## What is still broken or missing

1. **Zero-yield harvest minted and silently pruned (NEW-2).** A cold-planted stand has `yieldPotentialPerAcre = 0`, yet the harvest still appends `L-WO-002:potato:0cwt` (`harvest.ts:332-376`, `crop-completion.ts:1049`). No notice explains the empty harvest. See stage 2.
2. **Documented header/rock damage is still dead code (NEW-3).** `headerMismatchOutcome` and `rockIngestionOutcome` are defined in `src/farmbench/engine/harvest.ts:244-288` but have **zero production callers** (grep finds only `tests/unit/engine/crop-protection-harvest-settlement.test.ts`). `lat.md/crop-operations.md#Harvest losses and field history` still advertises them. Only stone dockage/damage actually applies to roots.
3. **Catalog harvest windows are misaligned with phenology.** Potato/beet reach maturity before their catalog harvest windows open; windows are not enforced, so the catalog gives no usable "when to dig" signal (carried over from v1; low impact because maturity is separately visible via `get_crop_guide`/`get_field_status`).
4. **No lot-targeted harvest inspection tool.** The cure outcome becomes visible only through inventory reads after the fact; orientation tools do not surface it at harvest time.

## Exact fixes

- Skip zero-quantity harvest lots and emit a `ZERO_HARVEST` notice naming soil temperature / `seedQuality` as the likely cause (`harvest.ts#harvestToInventory`, `crop-completion.ts:1049`).
- Either wire `headerMismatchOutcome` and `rockIngestionOutcome` into `applyHarvestCompletion` (near `crop-completion.ts:900-930`), keyed on the bound implement and field rock trap, or delete them and update `lat.md/crop-operations.md#Harvest losses and field history` so the docs stop promising damage that never happens.
- Add a `get_lot_inspection`-style read that reports `storageQuality`, grade and `harvestReport` for a `lotId`.

## Verdict

**Works on the real path.** The headline v1 blocker (default root harvest cannot activate) is fixed and probe-verified. Remaining issues are the silent zero-yield case and two advertised-but-dead damage helpers.
