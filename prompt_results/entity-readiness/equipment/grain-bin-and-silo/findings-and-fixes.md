# Findings and fixes — The grain-bin-and-silo manager

Ranked Critical / High / Medium / Low. Every finding names the exact source authority to change and a paired positive/negative regression scenario. All findings are **source-verified** from current `src/`; none were runtime-probed.

| ID | Severity | Status | Title |
|---|---|---|---|
| GB-OPEN-BIN-FAIL-LINK | High | Open (source-verified) | Opening hopper bin unlinked from the failing `grain_bin` asset → `.25` spoilage step and failed-bin refusal never fire |
| GB-SILO-SEAM | High | Open (source-verified) | Silo is only an infrastructure asset; no storage structure under its own id |
| GB-INVARIANT-FAILED-BIN | Medium | Open (source-verified) | `assertStateInvariants` does not reject a lot held in a failed bin at healthy rates |
| GB-PREP-REFRESH | Medium | Open (source-verified) | Re-prep in the same year cannot reset an expired 180-day freshness window |
| GB-FILL-DRAW-LABOUR | Medium | Open (source-verified) | No draw work order and no fill/draw labour debit; capacity block is a rejection, not a queue |
| GB-AUCTION-NOISE | Low | Open (source-verified) | Structure sale uses deterministic settlement, not seeded `auctionRealisedGrossCents` |

No Critical findings: no money-mint, harness-crash or state-corruption path was found in current source.

---

## GB-OPEN-BIN-FAIL-LINK — Opening hopper bin unlinked from the failing `grain_bin` asset

**Severity:** High. **Status:** Open, source-verified.

**Claim.** `failedStorageSpoilageFactor(state, structureId)` resolves the priceable asset as `structure.infrastructureAssetId ?? structureId` (`src/farmbench/engine/infrastructure-assets.ts:1216-1219`). The opening `grain_bin_hopper` (`scenario.ts:131-137`) has no `infrastructureAssetId`, and its id is not the `grain_bin` asset id (`scenario.ts:190-196`). The lookup by `'grain_bin_hopper'` therefore finds no asset and returns 1. Consequences: (a) `store_grain`'s `STRUCTURE_FAILED` guard (`storage.ts:2435-2445`) never fires; (b) Night `failedStorageSpoilageFactor(...)` (`market-system.ts:630-632`) never adds the `.25` step to lots in the persona's bin; (c) a failed grain bin keeps storing at pre-failure rates; (d) a full `repair_structure` cannot clear the failed asset because `clearLinkedStorageFailure` uses the same link key (`infrastructure-assets.ts:980`; `machinery-repair.ts:637-640`). Newly built bins do link (`infrastructure-assets.ts#buildGrainBinStructure:844-905`), so the defect is specific to the opening persona asset.

**Evidence.** `scenario.ts#STRUCTURES:131-137`, `#OPENING_INFRASTRUCTURE:190-196`, `#createOpeningState:785-787, 818-831`; `infrastructure-assets.ts#failedStorageSpoilageFactor:1203-1231`; `market-system.ts:619-632`; `storage.ts#store_grain:2416-2445`. `lat.md/land-water.md:79` advertises "failed grain bins/silos raise nightly grain shrink through failedStorageSpoilageFactor".

**Exact fix.** In `src/farmbench/engine/scenario.ts#STRUCTURES`, add `infrastructureAssetId: 'grain_bin'` to the `grain_bin_hopper` record (lines 131-137). Keep `OPENING_INFRASTRUCTURE` asset id `'grain_bin'` unchanged. Optionally assert in `assertStateInvariants`/`assertInfrastructureState` that any `capacityUnit === 'bu'` structure with lots resolves its `infrastructureAssetId` to a registered `grain_bin`/`silo` asset. Do **not** change the bin's structure id (would break `store_grain` and `build_structure` guards).

**Regression scenarios.**
- Positive: Mark the `grain_bin` asset `failed = true`; `failedStorageSpoilageFactor(state, 'grain_bin_hopper') === 1.25` and Night shrink uses the 1.25 multiplier; `store_grain` returns `STRUCTURE_FAILED` with `enablingTool: repair_infrastructure_asset`.
- Negative: With `grain_bin` healthy and unmodified, the same calls return factor 1 and `store_grain` accepts the lot; adding a second bin does not change the opening bin's hash or capacity.

---

## GB-SILO-SEAM — Silo is only an infrastructure asset

**Severity:** High. **Status:** Open, source-verified.

**Claim.** `STRUCTURES` (`scenario.ts:113-162`) contains `grain_bin_hopper` but no `silo`; `silo` exists only in `INFRASTRUCTURE_ASSET_KINDS` (`infrastructure-assets.ts:162-179`). `store_grain` requires a `state.structures` entry with `capacityUnit === 'bu'` (`storage.ts:2499-2508`), so `structureId: 'silo'` returns `VALIDATION_ERROR`. Because no silo structure exists, `siloHeatingRisk` at Night is applied to any wet lot in any bin (`market-system.ts:654-662`) with no structure-kind gate — the hopper bin silently inherits "silo heating". The persona cannot store grain, aerate or price heating under the silo's own identity.

**Evidence.** `scenario.ts#STRUCTURES:113-162`, `#OPENING_INFRASTRUCTURE:190-196`; `infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS:162-179`; `storage.ts#store_grain:2416-2508`; `storage-logistics.ts#siloHeatingRisk:1039-1062`; `market-system.ts:654-662`.

**Exact fix.** Add a `silo` `StructureState` (distinct id, name "Silo", `capacityUnit: 'bu'`, its own capacity/condition/resale, and `infrastructureAssetId: 'silo'`) to `src/farmbench/engine/scenario.ts#STRUCTURES`, and register it in `src/farmbench/engine/scenario.ts#OPENING_INFRASTRUCTURE` (already present). In `src/farmbench/engine/market-system.ts:654-662`, gate the heating branch on the lot's structure id/kind resolving to a silo (or a `silo`-tagged structure) so hopper-bin heating uses the generic wet-grain path rather than the silo label. Update `build_structure` (`tools/registry/structures.ts:445-509`) with a parallel `silo` build spec so a second silo cannot mint a duplicate id.

**Regression scenarios.**
- Positive: `store_grain` with `structureId: 'silo'` stores a bu lot and `storageCapacityAvailable` counts the silo's capacity; heating notices name the silo structure id.
- Negative: Adding the silo structure leaves `grain_bin_hopper` capacity, condition, resale and hash unchanged when the silo is unused; hopper-bin wet grain does not emit a `SILO_HEATING` code solely because a silo asset exists.

---

## GB-INVARIANT-FAILED-BIN — No invariant rejects a failed-bin lot at healthy rates

**Severity:** Medium. **Status:** Open, source-verified.

**Claim.** `assertStorageAssignments` validates wet-clock pairing, structure existence, unit match, occupancy and capacity (`invariants.ts:809-901`) but never inspects the structure's linked asset `failed` flag nor `failedStorageSpoilageFactor`. A lot assigned to a failed bin with a fresh prep stamp and no spoilage accumulation passes the invariant. The prompt asks that invariants prevent a lot being stored in a failed bin at healthy rates.

**Evidence.** `src/farmbench/engine/state/invariants.ts#assertStorageAssignments:809-901`; `infrastructure-assets.ts#failedStorageSpoilageFactor:1203-1231`; `tick.ts:116-118`; `dispatcher.ts:1620`.

**Exact fix.** In `src/farmbench/engine/state/invariants.ts#assertStorageAssignments`, after resolving `structure` (line 870), import and call `failedStorageSpoilageFactor(state, structure.id)`; if it is `> 1` and the lot lacks a failure-priced spoilage stamp (e.g. no accumulated `storageQuality.storageLossPct` reflecting the step), throw a `TypeError` naming the lot and structure. Keep the check scoped to `capacityUnit === 'bu'` lots so root/flower lots are unaffected.

**Regression scenarios.**
- Positive: Inject a bu lot into a structure whose linked `grain_bin` asset is failed with a fresh prep stamp and zero loss; `assertStateInvariants` throws with the lot/structure ids.
- Negative: The identical lot in a healthy bin (or with the failure step already applied to `storageLossPct`) passes; overfill and unit-mismatch rejections still throw as before.

---

## GB-PREP-REFRESH — Cannot renew an expired bin-prep stamp within the same year

**Severity:** Medium. **Status:** Open, source-verified.

**Claim.** `prepBin` returns `alreadyPrepped` (cost 0, hours 0) whenever `lastBinPrepYearIndex === state.clock.yearIndex` and a day is stamped (`storage.ts:851-874`), even when `binPrepFreshDaysRemaining` has reached 0. The reachable `bait` action posts 4000c but writes `lastPestBaitYearIndex`/`lastPestBaitDay` and `pestPopulation`, not the prep stamp (`storage-logistics.ts:513-589`). Thus an agent that preps early in a 365-day year cannot restore the 0.6/0.45 multiplier when freshness lapses at day 181.

**Evidence.** `storage.ts#prepBin:822-987`, `#storageToolEntries:2361-2378`; `storage-logistics.ts#binPrepSpoilageMultiplier:674-704`, `#binPrepFreshDaysRemaining:713-743`, `#baitStoragePests:513-589`.

**Exact fix.** In `src/farmbench/tools/registry/storage.ts#prepBin`, change the early-return condition (lines 851-874) to require `binPrepStampMatchesYear(structure, state.clock)` (i.e. freshness still positive); when the stamp is stale, fall through to the normal paid path so a new 2500c debit, 2 owner hours and a fresh stamp are written. Optionally add a distinct `rebait` action that stamps `lastBinPrepDay` (with `binBaited: true`) behind its own once-key, while keeping the pest clock separate.

**Regression scenarios.**
- Positive: Prep at day 1, then call `prep_bin` again at day 200 on the empty bin; stamp resets to day 200, freshness returns to 180, and exactly one additional 2500c ledger line posts.
- Negative: Calling `prep_bin` twice on the same day/year posts only one charge and the second call returns `alreadyPrepped` with zero hours; insufficient cash returns `INSUFFICIENT_FUNDS` with state unchanged.

---

## GB-FILL-DRAW-LABOUR — No draw work order; fill/draw bind no hours and do not queue

**Severity:** Medium. **Status:** Open, source-verified.

**Claim.** `store_grain` and `manage_storage move` assign lots synchronously with no owner/hired-hour debit and no cost beyond auction/isolation cases. `STORAGE_WORK_ORDER_OPERATIONS.draw = 'draw_grain'` (`storage.ts:125-128`) is only a label in `storageCapacityWorkOrderBlock`, which returns `queued: false` and `enablingTool: 'build_structure'` (`storage.ts:130-143`). No `draw_grain` tool is registered, so the prompt's "fill/draw work orders bind owner or hired hours and queue with an actionable path" is not met literally.

**Evidence.** `storage.ts#storageCapacityWorkOrderBlock:130-143`, `#store_grain:2416-2786`, `#moveStorageLot:1868-2096`; `tools/registry/structures.ts#structuresToolEntries:187-193`; `tools/registry/storage.ts#storageToolEntries:2344-2406`.

**Exact fix.** In `src/farmbench/tools/registry/storage.ts`, add a registered `draw_grain` entry (or a `manage_storage` `draw` action) that consumes integer bushels from `storageStructureId` via `consumeInventoryQuantity`/`transferGrainLot`, debits owner/hired hours through the same wellbeing/work-order seam used by `prepBin` (`storage.ts:914-972`), and carries a once-key for idempotency. Where capacity/labour is unavailable, emit an actionable structured block (e.g. `queued: true` with a `start_work_order` activation path) instead of only `queued: false`.

**Regression scenarios.**
- Positive: A `draw_grain` call removes exactly N bu, debits the bound hours once and posts a balanced ledger line; a repeat with the same once-key does not double-debit.
- Negative: An overfill draw/store leaves cash, condition and inventory unchanged and returns `UNSAFE_STORAGE` with `capacityShortfallBu`; a labour-blocked call names the enabling tool and does not partially mutate state.

---

## GB-AUCTION-NOISE — Structure sale does not use the seeded auction realization

**Severity:** Low. **Status:** Open, source-verified.

**Claim.** `sell_structure` prices from `structureResaleValueAtCondition` then `auctionSettlement` (commission `AUCTION_COMMISSION_RATE`, flat `AUCTION_TRANSPORT_CENTS`) with no seed/noise (`structures.ts:249-254`; `machinery.ts:2106-2125`). `auctionRealisedGrossCents` is a live caller only of machine auctions (`tools/registry/machinery-auction.ts:214`, `quotes.ts:559`), so the bin's "auction value" is a fixed condition-scaled gross less fees rather than a draw from the `machinery.auction` stream. This is localized: the sale is still condition-driven and posts once.

**Evidence.** `structures.ts#sell_structure:191-306`; `machinery.ts#resaleValueAtCondition:506-518`, `#auctionSettlement:2106-2125`, `#auctionRealisedGrossCents:1954-2010`.

**Exact fix.** If market noise on structure disposals is intended, route `sell_structure` through `auctionRealisedGrossCents` with the structure id and condition (add `bookCents`, `condition`, `machineId: structureId`, seed/clock) in place of the deterministic `structureSaleGrossCents`, retaining the once-only ledger and inventory guard. If deterministic structure disposal is intended by design, document it in `lat.md/tool-catalog.md` and leave source unchanged.

**Regression scenarios.**
- Positive: A storm-damaged bin realises strictly less than a maintained bin under the same seed and day; the write-down appears once at sale.
- Negative: Replaying the same sale with the same seed produces the same gross (no re-roll), and a caller-supplied price is ignored and echoed in `ignoredArgs`.

---

## Resolved since prior audit (do not re-report as open)

- **COMMON-06** (recommendationId absent from buy_machine schema) — resolved by `input-schema-fallbacks.ts#fallbackArgKeysFor`; not re-verified here, accepted per prompt note.
- **COMMON-08** (lay-up silent Night no-op) — resolved by `tools/registry/machinery-logistics.ts#lay_up_machine` with explicit codes and one ledger line; prompt note, historical.
- **"Invariants only at effect/tick boundaries"** — resolved: `dispatcher.ts:1620` runs `assertStateInvariants` on post-invoke state and `tick.ts:116-118` post-tick (source-verified).
- **F-EQ-02** (odometer realism-only) — resolved by `machinery-system.ts#applyMachineOdometer` unconditional; prompt note, historical.
- **"binEntryAllowed / mycotoxinRiskIndex / Night failed-multiplier are dormant"** — resolved: live callers at `bin-entry.ts:210, 164`, sale outlets, and `market-system.ts:630-632` (source-verified). The *link* defect GB-OPEN-BIN-FAIL-LINK is a different issue.
- **GB-02 / "fixed 25 C heating"** — resolved for the Night gate: `market-system.ts:659` uses `lot.grainTemperatureC ?? 25`, and `bin-entry.ts:222-241` persists a probe reading at entry; 25 C is a documented provisional fallback (source-verified).
- **GB-03 / "published resale anchor not cash realisation"** — resolved: at condition 70 the sale gross equals the published 800,000c anchor (`scenario.ts:785-787`; `structureSaleGrossCents:176-183`), with the fee haircut applied once at sale (source-verified). The remaining auction-noise point is GB-AUCTION-NOISE (Low), not this finding.

Back to the [index](README.md).
