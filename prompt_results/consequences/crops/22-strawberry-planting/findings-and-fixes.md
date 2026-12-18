# Findings and fixes — strawberry planting block (`22-`)

## Severity rubric (shared consequence contract)

- **Critical** — duplicate or minted cash/NAV, corrupted settlement, or state that cannot be reconciled.
- **High** — a required consequence class cannot be triggered, a normal domain refusal becomes a harness fault, or an unrealizable asset is scored.
- **Medium** — incomplete propagation/observation/accounting or an economically inverted incentive.
- **Low** — disclosure, a dead constant, or metadata inconsistency.

All findings below are **source-verified** in the current working tree; none is
runtime-probed. No Critical finding was found: every money path posts a balanced
pair once under a state guard, and no caller can mint an unhaircut value. Counts:
**0 Critical, 4 High, 9 Medium, 4 Low** (17 total; 16 historical + 1 new).

## Resolved since prior audit

Prior `prompt_results/consequences/crops/strawberry-planting/**` reports were
consulted as **historical** leads only. Every old finding was re-derived from
current source. **No prior finding is resolved in the current tree.** Each is
listed with the current symbol that still exhibits or implements it:

| Old finding | Status | Current source evidence |
|---|---|---|
| F1 no stand-loss state / dead disease writer | **Still open** | `STR#recordBlockDiseasePressure` definition-only; no `standLossPct` in `PerennialBlockState`; `establishBlock#orchardReplantSuccessorPressure` is the only disease writer |
| F2 refused `sample` lot keeps positive NAV | **Still open** | `scoring.ts#collectRawSums` sums `lot.valueCents` with no grade filter; no Night write-down |
| F3 refusal codes unregistered | **Still open** | `QUALITY_REFUSED`, `INSTANT_SALE_ONLY`, `FLOWER_BUNCH_ONLY` absent from `tools/tool-codes.ts#TOOL_RESULT_CODE_LITERALS` and `#DOMAIN_REJECTION_CODES`; `dispatcher.ts#envelope ~725` / `~1575` classify as `HARNESS_ERROR` |
| F4 thin costs with no benefit | **Still open** | `establishBlock` seeds `cropLoadPct:75`; `thinFruit` is the only other writer; no fruit-set escalation |
| F5 `frostHarvestGateForField` no caller | **Still open** | `water-operations.ts#frostHarvestGateForField` definition-only for block harvest; `harvest_perennial_block` invokes only `harvestBlock` |
| F6 skipped-year marker has no live caller | **Still open** | `STR#recordBlockSkippedYear` definition-only; `backfillSkippedYears` runs only inside a later `harvestBlock` |
| F7 harvest has no maturity window | **Still open** | `STR#harvestBlock` checks age and establishment-day only |
| F8 haircut not disclosed pre-commitment | **Still open** | `REG#get_perennial_profiles` shows unhaircut `realizableValueCentsPerAcre`, no `provisionalHaircutPct` |
| F9 `sell_product` dead-end redirect | **Still open** | `market-sale-redirect.ts#cropSaleRedirectFor` has no perennial branch; returns `['sell_spot','sell_direct']` for lb lots |
| F10 establishment balance stranded in `equipment` | **Still open** | `STR#establishBlock` debits `equipment`; `STR#removeBlock` credits only salvage; no disposal-loss posting |
| F11 disposal bypasses lien | **Still open** | `STR#disposePerennialFruitLot` has no `lienSaleGuard`; donation/processing callers do not check |
| F12 establishment races a plant order | **Still open** | `STR#establishBlock` checks only `field.cropStand`/fishPond/enterpriseUse/energyUse, not pending orders or zones |
| F13 `chillHours` unconsumed | **Still open** | `STR#PERENNIAL_PROFILES.strawberry.chillHours` has no reader in `src/farmbench` |
| F14 care-window next-open metadata | **Still open** | `STR#nextWindowOpen` always returns `startDay`; `REG#careWindowData` omits `nextOpenYearIndex` |
| F15 haircut on all seasons | **Still open** | `STR#harvestBlock` `provisional = cropId === 'strawberry'` regardless of age |
| F16 no fruit cold chain | **Still open (by design)** | `STR#FRUIT_INSTANT_SALE_BASIS` discloses instant sale; no cooler/holding seam for fruit lots |

**New in this audit:** F17 (post-prune frost recovery unreachable). No old finding
was resolved, so there is no implementing symbol to credit for a resolution.

---

## High

### F3 — Fruit refusal codes are unregistered and become harness faults

- **Where:** `src/farmbench/engine/perennial-blocks.ts#FRUIT_QUALITY_REFUSAL_CODE` (`QUALITY_REFUSED`), `#FRUIT_INSTANT_SALE_ONLY_CODE` (`INSTANT_SALE_ONLY`), `#FRUIT_FLOWER_LOT_CODE` (`FLOWER_BUNCH_ONLY`); `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODE_LITERALS`, `#DOMAIN_REJECTION_CODES`, `#LEGACY_TOOL_CODE_ALIASES`; `src/farmbench/runner/dispatcher.ts#envelope` (~725) and the unknown-code branch (~1575).
- **Caller chain:** `sell_perennial_fruit` invoke → `sellPerennialFruitLot` failure → `{state, code:'QUALITY_REFUSED'}` → `dispatcher.ts#envelope → canonicalToolCode → requireToolResultCode` → `isKnownToolCode === false` → `HARNESS_ERROR` retained in `session.harnessErrors`. Also fires for `INSTANT_SALE_ONLY` (relabelled lot) and `FLOWER_BUNCH_ONLY`.
- **Persisted before/after:** state unchanged in both cases; the attempt's telemetry gains a harness error instead of a domain refusal.
- **Ledger/NAV effect:** none directly; a programming-fault label can taint attempt rankability.
- **Evidence class:** source-verified (the three literals are absent from `tool-codes.ts`; the dispatcher path is explicit).
- **Exact fix:** add the three literals to `TOOL_RESULT_CODE_LITERALS` and `DOMAIN_REJECTION_CODES` in `src/farmbench/tools/tool-codes.ts`; do **not** add them as `LEGACY_TOOL_CODE_ALIASES` because they must remain distinct domain refusals. Re-emit the tool manifest so provider schemas and result-code registries agree.
- **Positive regression:** sell a `sample` lot → `status:'rejected'`, `code:'QUALITY_REFUSED'`, zero harness errors; relabelled lot → `INSTANT_SALE_ONLY`; flower lot → `FLOWER_BUNCH_ONLY`.
- **Negative regression:** a sound lot still returns `OK` with one cash posting; `SALE_REQUIRES_LIEN_RELEASE` and `INVALID_SALE` remain registered and unchanged.

### F2 — Refused `sample` fruit lot carries positive NAV and can never be sold

- **Where:** `src/farmbench/engine/perennial-blocks.ts#harvestBlock` (grade thresholds, `valueCents`), `#FRUIT_REFUSED_GRADES`; `src/farmbench/engine/scoring.ts#collectRawSums` (line ~771), `#FORCED_LIQUIDATION_HAIRCUTS.inventory`.
- **Caller chain:** `harvest_perennial_block` → `harvestBlock` mints `grade:'sample'`, `valueCents ≈341,000¢` (`round(acres×14,000×0.682)×110×0.65×0.5`); `sell_perennial_fruit` refuses; disposal is reachable only via `donate`, `process_value_added_batch`, or a market-channel forced-sale branch. No Night pass writes the lot down.
- **Persisted before/after:** before harvest: no lot; after: `FRUIT-<fieldId>-<year>` with positive `valueCents` and refused grade, held until paid disposal.
- **Ledger/NAV effect:** holding NAV +≈341,000¢ and forced NAV +≈290,000¢ for an asset whose only exit is a 2,500¢ loss; disposal then posts `losses` 2,500 / `cash` 2,500.
- **Evidence class:** source-verified.
- **Exact fix:** in `scoring.ts#collectRawSums`, price inventory lots with a single helper that returns 0 (or `−FRUIT_DISPOSAL_COST_CENTS`) for `FRUIT_REFUSED_GRADES.includes(lot.grade)`, keeping the grade gate in `perennial-blocks.ts` as the sole authority; or mint no value-bearing lot at harvest and route the refused harvest result directly to `disposePerennialFruitLot`. Optionally add a Night write-down if the lot is retained.
- **Positive regression:** an unpruned/overloaded block's `sample` lot contributes exactly 0 to both NAV bases; `sell_perennial_fruit` returns the registered refusal; disposal posts one 2,500¢ loss.
- **Negative regression:** a `US No. 2` lot contributes its book value and sells at that value; `US No. 1` is unchanged.

### F17 — A frost injury stamped after the season's prune has no reachable paid recovery

- **Where:** `src/farmbench/engine/perennial-blocks.ts#pruneBlock` (patch at ~553–560), `#blockWinterInjuryPctForCold` (year stamp check ~744), `#lastPruneSeasonStartYear`, `#careSeasonStartYear`, `#perennialBlockAlerts` (frost alert ~1720–1740).
- **Caller chain:** day-1 `prune_perennial_block` → `pruneBlock` patches prune stamps but **not** `lastFrostInjuryYearIndex` when no injury exists; Night `agronomy.ts#... ~1370` → `winterInjuryStampedField` → `recordBlockWinterInjury` stamps 50% injury on day 60; `perennial:frost:<fieldId>` advertises `enablingTool:'prune_perennial_block'`; a second `prune_perennial_block` → `pruneBlock` returns `PRECONDITION_FAILED` because the season's prune is already used.
- **Persisted before/after:** before second prune: `frostInjuryPct:50`, `lastFrostInjuryYearIndex:year`, prune stamp for the season present; after: unchanged. Harvest then applies `×(1−0.5)` and the 0.6 floor → `sample`.
- **Ledger/NAV effect:** none on the refusal itself; the lost grade halves (or worse) the haircut lot value and pushes it into the refused-lot NAV problem (F2).
- **Evidence class:** source-verified.
- **Exact fix:** stamp `lastFrostInjuryYearIndex` on every paid prune (not only when clearing an injury) so a post-prune cold is suppressed for that crop year; **or** add a distinct, bounded, once-per-year paid frost-recovery action (new tool/engine helper) that is not gated by the prune-season stamp, and name it in the frost alert. Keep `pruneBlock` as the writer of the recovery stamp to preserve one writer.
- **Positive regression:** prune day 1, cold day 60, prune recovery again (new action or stamp rule) → `frostInjuryPct:0`, one 12,000¢ posting, harvest returns to the pre-frost grade.
- **Negative regression:** a second ordinary prune in the same dormant season is still refused; a cold at or above −1 °C produces no stamp; a non-provisional block is unaffected.

### F1 — No live in-season disease/stand-loss writer; `recordBlockDiseasePressure` is a dead helper

- **Where:** `src/farmbench/engine/perennial-blocks.ts#recordBlockDiseasePressure` (definition-only), `#diseasePressurePct`, `#blockStandHealth01`, `#perennialBlockFactor`, `#orchardReplantSuccessorPressure`; `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` (`strawberry:'orchard_replant'`), `#perennialBlockHealthFactor`; `lat.md/crops.md` claims the helper is live (committed-artifact discrepancy).
- **Caller chain:** `establish_perennial_block` → `establishBlock` → `orchardReplantSuccessorPressure` writes `diseasePressurePct` only at establishment; `harvest_perennial_block` → `harvestBlock` → `perennialBlockFactor` reads it. No tool, Night pass or engine caller invokes `recordBlockDiseasePressure`; the only other write is `removeBlock`'s `fieldHistory` row.
- **Persisted before/after:** before and after a full in-season life of neglect: no disease stamp; only a successor block on the removed field can start with disease 1–100.
- **Ledger/NAV effect:** none directly; disease 100 would lower the factor through `perennialBlockHealthFactor` to ×0.85 at harvest, but no live path creates it.
- **Evidence class:** source-verified.
- **Exact fix:** add a Night consumer in `agronomy.ts`/`finance-system.ts` that derives block disease from a persisted source (e.g., pest pressure on the field, frost injury and unpruned age) and calls `recordBlockDiseasePressure`; add a persisted `standLossPct` consumed by `perennialBlockFactor` and `harvestBlock` with a paid re-establish/removal recovery; keep `orchardReplantSuccessorPressure` as the only successor writer.
- **Positive regression:** a neglected block accumulates disease/stand loss; next harvest quantity and grade fall; `perennial:disease:<fieldId>` names `remove_perennial_block`; a paid replant on a clean field starts at zero disease.
- **Negative regression:** a pruned, healthy block keeps `diseasePressurePct` absent and health exactly neutral; a clean succession yields no pressure.

---

## Medium

### F4 — Skipping the annual thin is free while thinning is pure cost

- **Where:** `src/farmbench/engine/perennial-blocks.ts#establishBlock` (`cropLoadPct: profile.targetCropLoadPct`), `#thinFruit`, `#perennialBlockFactor` (overload branch), `#perennialBlockAlerts`; `REG#PERENNIAL_OWNER_HOURS`.
- **Caller chain:** establishment seeds 75; `thinFruit` is the only other writer and can only move load inside 90–150. At harvest the only penalty is `load > 75`, so leaving 75 costs nothing and paying 18,000¢/acre buys no factor benefit.
- **Persisted before/after:** skip: load stays 75, no `lastThinYearIndex`, 0¢. Perform: `lastThinYearIndex`, `lastThinDay`, load 75, −18,000¢/acre, +2 owner hours.
- **Ledger/NAV effect:** thin posts `labor` 18,000 / `cash` 18,000 for zero yield change; skipping improves cash by 18,000¢ at identical grade.
- **Evidence class:** source-verified.
- **Exact fix:** make thinning consequential — set the bearing-year load above target at fruit set (persisted, e.g., in `agronomy.ts` for a block field at the thin window) or degrade load with biennial carry-over, so `thinFruit` toward 75 removes a real penalty; if the mechanic is intentionally decorative, remove `thin_perennial_fruit` from required care and the alert set.
- **Positive regression:** after fruit set the block starts above 75; one in-window thin to 75 restores the full factor and clears the alert.
- **Negative regression:** a block already at 75 is not penalised; an out-of-window thin remains `PRECONDITION_FAILED`.

### F5 — Block-aware frost harvest gate has no caller

- **Where:** `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`; `REG` `harvest_perennial_block` invoke; `src/farmbench/engine/weather.ts#FROST_CROP_HARDINESS_C` (`strawberry: -1`); `src/farmbench/engine/water-rights.ts#FROST_HARDINESS_PROVISIONAL_CROP_IDS`.
- **Caller chain:** the wrapper reads `field.perennialBlock?.cropId` but no harvest tool calls it; `harvest_perennial_block` calls only `perennialCapacityGate` → `harvestBlock`. Provisional hardiness is disclosed in `get_perennial_profiles`/`lat.md` but never gates a harvest.
- **Persisted before/after:** no state change either way; the missing artifact is a warning/override record and `qualityRisk` in the harvest result.
- **Ledger/NAV effect:** none directly; frost risk is not priced into the lot.
- **Evidence class:** source-verified (definition plus no caller in `src/farmbench`).
- **Exact fix:** call `frostHarvestGateForField(field, forecastMinC, args.override)` in `harvest_perennial_block`; when `requiresOverride`, return `PRECONDITION_FAILED` with `enablingTool:'harvest_perennial_block'`, the gate `warnings` and `qualityRisk`, and persist the accepted risk in `harvestBlock.data`.
- **Positive regression:** harvesting under a forecast at/below −1 °C requires `override:true` and reports provisional hardiness; a warm forecast harvests normally.
- **Negative regression:** annual grain harvest frost gates and non-provisional crops are unaffected.

### F6 — `recordBlockSkippedYear` has no live caller; a skipped year is marked lazily

- **Where:** `src/farmbench/engine/perennial-blocks.ts#recordBlockSkippedYear`, `#backfillSkippedYears`, `#boundedYieldHistory`, `#harvestBlock`; `lat.md/crops.md` asserts immediate persistence (committed-artifact discrepancy).
- **Caller chain:** no production caller for the public helper. `backfillSkippedYears` runs only inside a later successful `harvestBlock`, so a skipped year is marked only if a future harvest occurs; removal or a second skip leaves no record.
- **Persisted before/after:** before: no entry for the lost bearing year; after a later harvest: one `{year, score:0, skipped:true}` row (excluded from biennial mean and slot).
- **Ledger/NAV effect:** none; skipping posts no penalty and keeps the block as a NAV asset.
- **Evidence class:** source-verified.
- **Exact fix:** add a year-boundary/Night pass that calls `recordBlockSkippedYear` for every bearing block with no real record once the crop year closes; publish the marker in `perennialBlockView`/`get_perennial_status` so the gap is visible before a later harvest.
- **Positive regression:** skip the bearing year → at day 365 the block carries one skipped marker and the alert says so; a later harvest does not duplicate it.
- **Negative regression:** a real harvest writes no skip marker; backfill adds no second marker.

### F7 — Harvest has no maturity window beyond the establishment day

- **Where:** `src/farmbench/engine/perennial-blocks.ts#harvestBlock` (age gate ~980–987), `#perennialBlockFactor`.
- **Caller chain:** `harvest_perennial_block` is admitted any `M/A/E` day; age 1 satisfies bearing; the only day check is `yearIndex === establishedYearIndex && day <= establishedDay`. A block established and pruned on day 1 can harvest on day 2 with a full-year lot, also avoiding a later frost stamp.
- **Persisted before/after:** day-2 harvest writes a full first-year yield record and lot; no growth window is persisted.
- **Ledger/NAV effect:** full-year lot value is realized after one day of growth.
- **Evidence class:** source-verified.
- **Exact fix:** add a persisted maturity gate (e.g., accumulated block GDD or `day > profile.thinEndDay` for a bearing-year harvest) consumed by `harvestBlock`, with an override only if it prices a quality discount.
- **Positive regression:** day-2 harvest refused `NOT_BEARING`; harvest after the window succeeds and applies care history.
- **Negative regression:** a second-season block is not blocked by a stale first-season stamp.

### F8 — The 50% provisional haircut is not disclosed before commitment

- **Where:** `src/farmbench/engine/perennial-blocks.ts#FAST_BEARING_PERENNIAL_PROVISIONAL`, `#fastBearingProvisionalHaircutPct`; `REG#get_perennial_profiles` (`provisional` object, `realizableValueCentsPerAcre`); `src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts`.
- **Caller chain:** the profile row discloses issue/limitation/constant id but not `provisionalHaircutPct`; `realizableValueCentsPerAcre = yield × price` unhaircut, and the payback alert uses the same figure. The haircut is visible only after harvest or at sale.
- **Persisted before/after:** read-only; no state. Pre-commitment payback overstates realizable value by 2× (1,540,000¢ vs 770,000¢/acre).
- **Ledger/NAV effect:** none directly, but it can drive an unprofitable commitment.
- **Evidence class:** source-verified.
- **Exact fix:** include `provisionalHaircutPct: fastBearingProvisionalHaircutPct()` and `haircutRealizableValueCentsPerAcre` in the strawberry row of `get_perennial_profiles` (and in `perennialBlockView`/`perennialPaybackAlerts`), reading the same register tolerance through `findSource`.
- **Positive regression:** pre-commitment disclosure shows 50% and the haircuted value; a register edit changes both disclosure and lot haircut.
- **Negative regression:** non-provisional profiles carry no haircut fields.

### F9 — `sell_product` redirects a strawberry lot to outlets that cannot price it

- **Where:** `src/farmbench/tools/registry/markets.ts#sell_product` (~976), `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor`.
- **Caller chain:** `sell_product(product:'strawberry')` → `cropSaleRedirectFor` → unit `lb` → `['sell_spot','sell_direct']`; neither has a catalog quote for strawberry. `sell_perennial_fruit`, the only settling outlet, is never named (harvest data does name it).
- **Persisted before/after:** no state change; the lot stays in inventory.
- **Ledger/NAV effect:** none; the lot cannot be monetized through the generic route.
- **Evidence class:** source-verified.
- **Exact fix:** in `cropSaleRedirectFor`, when the lot's product satisfies `isPerennialCropId(productId)`, return `redirect:['sell_perennial_fruit']` with a reason; import the identity helper from `perennial-blocks.ts`.
- **Positive regression:** `sell_product` on a strawberry lot returns the perennial redirect and `sell_perennial_fruit` settles it.
- **Negative regression:** bushel grain still redirects to `sell_spot`/`settle_elevator`; flower bunches keep their flower path.

### F10 — Block removal strands the establishment balance in `equipment`

- **Where:** `src/farmbench/engine/perennial-blocks.ts#establishBlock` (debit `equipment`), `#removeBlock` (credit `equipment` by salvage only); `src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS`.
- **Caller chain:** establishment posts `equipment` 600,000 / `cash` 600,000 for a NAV-bearing **structure**; removal posts `cash` salvage / `equipment` salvage. `data.removalHaircutCents` reports `navBasis − salvage` but nothing posts it.
- **Persisted before/after:** after a year of monthly wear the structure resale is ≈564,000¢ on a 600,000¢ basis; removal leaves ≈36,000¢ in `equipment` with no structure.
- **Ledger/NAV effect:** balance-sheet assets/equity overstated; benchmark NAV (state-based) is correct because scoring prices the structure bucket.
- **Evidence class:** source-verified.
- **Exact fix:** post establishment to `structures` (matching the NAV bucket and `sell_structure`), and in `removeBlock` post the residual `navBasisCents − salvageValueCents` to a disposal-loss account in the same balanced entry.
- **Positive regression:** after removal the `structures`/`equipment` balance for `PERENNIAL-<fieldId>` is zero and the loss equals `removalHaircutCents`.
- **Negative regression:** a same-year-harvest removal (salvage 0) posts the full basis as a loss once; a liened structure still refuses removal.

### F11 — Fruit disposal bypasses the lien lock at donation and processing

- **Where:** `src/farmbench/engine/perennial-blocks.ts#disposePerennialFruitLot` (no `lienSaleGuard`); `src/farmbench/tools/registry/community.ts#disposeRefusedLotForDonation` (~243), `src/farmbench/tools/registry/value-added-processing.ts#disposeRefusedLotForProcessing` (~56), `src/farmbench/tools/registry/market-channels.ts` (~715, the one path that checks `lienSaleStatusForLot` first).
- **Caller chain:** `donate` and `process_value_added_batch` call `disposePerennialFruitLot` for a refused grade without any pledge query; the shared helper itself has no lien check.
- **Persisted before/after:** a pledged refused lot is removed from inventory and 2,500¢ is posted, leaving a collateral marker pointing at a nonexistent lot.
- **Ledger/NAV effect:** `losses` 2,500 / `cash` 2,500; inventory book value decreases; lender's collateral coverage silently drops.
- **Evidence class:** source-verified.
- **Exact fix:** put `lienSaleGuard(state.programsState?.applications ?? [], lotId)` inside `disposePerennialFruitLot`, returning `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool:'pay_off_lien'`/`'release_lien'`; then the three outlets share one decision.
- **Positive regression:** a pledged refused lot is refused at donation and processing with the lien code and is unchanged; after release, disposal succeeds once.
- **Negative regression:** an unpledged refused lot still disposes for 2,500¢; a missing lot returns `NO_SUCH_LOT` without a charge.

### F12 — Establishment can race a pending plant order or zoned stand

- **Where:** `src/farmbench/engine/perennial-blocks.ts#establishBlock` (checks `field.cropStand`, fishPond, enterpriseUse, energyUse); `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`; `src/farmbench/tools/registry/field-work.ts` plant-order creation.
- **Caller chain:** `plant_field` can create/activate a plant order before a stand exists; `establish_perennial_block` then succeeds because `field.cropStand` is still undefined; the order later completes and writes an annual stand onto a field carrying a block. Zoned stands live on zones, which `establishBlock` never checks.
- **Persisted before/after:** field ends with both `perennialBlock` and a `cropStand` (or zone stands).
- **Ledger/NAV effect:** both enterprises can harvest one field; the block factor also multiplies the annual stand's quality in `agronomy.ts`.
- **Evidence class:** source-verified.
- **Exact fix:** add one mutual-exclusion authority used by both `establishBlock` and `applyPlantCompletion` (and zone planting): refuse while `field.perennialBlock` exists **or** an active plant/harvest order targets the field **or** any zone carries a stand.
- **Positive regression:** create a plant order, establish a block, then complete the order → completion refused and the block remains the only enterprise.
- **Negative regression:** a normal plant order on a block-free field still completes.

---

## Low

### F13 — `chillHours` is published but never consumed

- **Where:** `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES.strawberry.chillHours` (400).
- **Caller chain:** no reader in `src/farmbench`; `crop-zones.ts` chill is a separate annual vernalization path.
- **Ledger/NAV effect:** none; the published 400 chill hours imply a mechanic that does not exist.
- **Evidence class:** source-verified.
- **Exact fix:** either consume chill in `perennialBlockFactor` (a bounded winter-chill factor from the weather record) or remove `chillHours` from the profile and docs.
- **Positive regression:** a low-chill winter lowers the factor; a normal winter is neutral.
- **Negative regression:** an apple block's chill value does not change when strawberry is edited.

### F14 — Care-window metadata is inconsistent about next opening

- **Where:** `src/farmbench/engine/perennial-blocks.ts#nextWindowOpen`, `#daysPastWindow`, `#perennialBlockAlerts`; `REG#careWindowData`.
- **Caller chain:** `nextWindowOpen` always returns `nextOpenDay: startDay` (only `nextOpenYearIndex` varies), even while the window is open; `careWindowData` publishes `nextOpenDay: open ? null : startDay` and drops the year index entirely.
- **Ledger/NAV effect:** none; a misleading deadline can cause a missed window.
- **Evidence class:** source-verified.
- **Exact fix:** share one helper returning `{open, nextOpenDay, nextOpenYearIndex}` and use it in both the alert and `careWindowData`, distinguishing wrap and plain windows.
- **Positive regression:** on day 200 for a 90–150 window, the alert says next opening is day 90 of the next year; while open, `nextOpenDay` is null.
- **Negative regression:** a wrap-around prune window still reports the same-year day 340 opening when between windows.

### F15 — The provisional haircut is not scoped to the first bearing year

- **Where:** `src/farmbench/engine/perennial-blocks.ts#harvestBlock` (`provisional = cropId === FAST_BEARING_PERENNIAL_PROVISIONAL.cropId`), `#FAST_BEARING_PERENNIAL_PROVISIONAL.limitation`.
- **Caller chain:** every strawberry harvest in every season stamps `provisional:true` and halves value, though the provisional basis is the first-year bearing claim.
- **Persisted before/after:** a second-season lot carries the same provisional fields and 50% haircut as the first.
- **Ledger/NAV effect:** second-season gross is halved (age-2 factor 1.2 → ≈1,848,000¢ → 924,000¢).
- **Evidence class:** source-verified.
- **Exact fix:** decide and document scope: gate the haircut on `age === profile.bearingAgeYears` and carry the constant id only for that lot, **or** state explicitly in `FAST_BEARING_PERENNIAL_PROVISIONAL.limitation` and `get_perennial_profiles` that it is a permanent band on unverified yield/price.
- **Positive regression:** the chosen scope is visible in the profile disclosure and matches lot fields.
- **Negative regression:** a non-strawberry lot is never haircut.

### F16 — No fruit cold chain or holding loss (disclosed by design)

- **Where:** `src/farmbench/engine/perennial-blocks.ts#FRUIT_INSTANT_SALE_BASIS`, `#sellPerennialFruitLot`; no fruit cooler/holding seam exists.
- **Caller chain:** harvest stamps instant sale with no holding window; sale settles at book value; storage/cooler tools do not accept fruit lots. Relabelling is rejected via `isFruitInstantSaleBasis`.
- **Persisted before/after:** holding a fruit lot warm or long changes nothing.
- **Ledger/NAV effect:** none; the prompt's "poor storage" failure class cannot be triggered.
- **Evidence class:** source-verified; committed-artifact (`lat.md/crops.md` calls it "instant-sale by design").
- **Exact fix:** add a bounded fruit storage-quality record (cooler requirement, days held, temperature) consumed at sale, or keep instant sale and publish `FRUIT_INSTANT_SALE_BASIS` in `get_perennial_profiles` as an explicit simplification.
- **Positive regression:** seven warm days lower sale value; immediate sale keeps book value.
- **Negative regression:** a properly cooled lot keeps full book value; a relabelled lot still cannot use the book-value path.
