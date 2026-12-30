# Findings and fixes — honey bees

All findings are `source-verified` from the current `src/` tree; catalog facts are `committed-artifact`. No runtime probe was run. Severity is impact on the ten consequence gates.

## Severity-ranked findings

### F-01 — High — Paid pollination (`rent-out`) fee income is unreachable through public tools

- **Where:** `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts` (`accept_contract` branch); `src/farmbench/engine/bees.ts#pollinationContractIsInternal`; settlement branch `internalService` in `createApiarySystem`.
- **Chain:** `pollinationOffers` only emits offers from `state.fields`; `accept_contract` rejects a missing/unknown field (`VALIDATION_ERROR`/`UNKNOWN_FIELD`) so `bindingFieldId` is always a farm field; `pollinationContractIsInternal` therefore always returns true, `direction:'internal'`, `feeDepositCents = 0`, `nightPayableCents = 0`. The entire externally paying `rent-out` flow exists in the engine (`pollinationRevenueCents`, `pollinationSettlementOnceKey`, `POLLINATION_BOOKING_FEE_SHARE`) but no public tool can reach it.
- **Fix:** allow offers/counterparties not backed by a farm field (e.g. a `neighbourFieldId`/`externalOffer` variant), or make `pollinationContractIsInternal` require an explicit `direction:'internal'` instead of inferring from `fieldId ∈ state.fields`; keep `bindingFieldId` inside `state.fields` only for the internal path. Add a `rent-out` acceptance test asserting a non-zero deposit + settlement posting.
- **Negative regression:** with F-01 unfixed, `accept_contract` for a field offer never posts `apiary:pollination-booking-deposit:*` and `settlementCents` is never paid to cash (assert no `custom_work` credit and `cashCents` unchanged after contract settlement).
- **Positive regression:** a genuine external offer settles `rent-out`: `pollinationSettlementOnceKey` posts once, `cashCents` rises by `settlementCents − depositAppliedCents`, and a replay does not post again.

### F-02 — High — Harvested oversupply discount is never applied by `sell_product`

- **Where:** `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney` (stamps `honeyOversupplyDiscountCents` via `withHoneyOversupplyOnLot`); the only consumer is `src/farmbench/tools/registry/markets-specialty.ts` (`honeyOversupplyDiscountForSale`). `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` never reads it.
- **Chain:** `resolveHoneyOversupply` computes `discountCents` from `DEFAULT_BUYER_CHANNEL_LB` and booked storage, and `withHoneyOversupplyOnLot` writes it to the lot. The ordinary honey sale path computes `settledLotPriceCents` from grade only and never subtracts the stored discount, so the bumper-flow discount is silently lost (the lot still sells at full grade price).
- **Fix:** in `sellLivestockProduct`, for `productId === 'honey_extracted'`, subtract the proportional `honeyOversupplyDiscountForSale(lot, quantity)` from the payable cents before the ledger posting (or fold the discount into the persisted lot `valueCents` at harvest). Add a check that the sum of applied discounts equals the lot's stamped `honeyOversupplyDiscountCents` at full sale.
- **Negative regression:** harvest >500 lb (capacity permitting) → lot carries `honeyOversupplyDiscountCents > 0`; `sell_product product=honey_extracted` pays `valueCents` without deducting → assert the bug today.
- **Positive regression:** same lot sold → cash revenue equals `gross − discountCents`; partial sales apportion the discount exactly once.

### F-03 — High — Neighbour honey trade and donation bypass honey grade, buyer standing and channel cap

- **Where:** `src/farmbench/tools/registry/community.ts` `trade_with_neighbour` sell branch (prices via `neighbourPriceCents(neighbour.standing, product.base_price.amount_cents, false)`); `donate` branch; `src/farmbench/engine/community.ts#neighbourSaleBlock` only blocks withdrawal/residue/traceability.
- **Chain:** `trade_with_neighbour` computes `unitPrice` from the catalog base price and the *neighbour's* standing, with no reference to `lot.grade`, `honeyGradeFromHiveState`, or `derivedApiaryBuyerStanding`; `donate` pays no cash and only checks `neighbourSaleBlock`. A processing/smoke-tainted honey lot therefore clears at full base price through the neighbour/donation side doors.
- **Fix:** in the `trade_with_neighbour` non-`bu` sell branch route `honey_extracted` through the same `worstGrade` + `buyerChannelGate`/`gradeMultiplier` pricing as `sellLivestockProduct`, or add a `honeyGradeMultiplier` factor using `lot.grade`. For donation, keep it cashless but refuse `processing`/residue-failed honey through the existing `disposeRefusedLotForDonation` path.
- **Negative regression:** a processing-grade honey lot sold to a neighbour pays full `base_price × neighbourMultiplier` (assert the leak today).
- **Positive regression:** after the fix, same lot yields `base × neighbourMultiplier × 0.4`, and a `suspended` buyer standing refuses the sale.

### F-04 — Medium — Baseline +1 health/tick masks dearth, water and siting debits

- **Where:** `src/farmbench/engine/bees.ts#updateColony` (`healthPct: miteLevel > MITE_HEALTH_DEBIT_THRESHOLD ? … − 0.5 : Math.min(100, colony.healthPct + 1)`); subsequent per-tick debits in `createApiarySystem` (`−0.25×(1−bloomMultiplier)` dearth, `−0.5` water, `−0.375` siting).
- **Chain:** below the mite gate `updateColony` restores +1 health per tick, then the dearth/water/siting debits subtract 0.175–0.5, leaving a net **gain** of +0.5 to +0.825 per tick. A starved, dehydrated or badly-sited colony can still climb back to 100% health, so the immediate health harm is not durable.
- **Fix:** gate the +1 recovery on colony condition (only when `miteLevel <= threshold`, `forageDearthTicks <= grace`, water sufficient and siting healthy), or reduce recovery to +0.25/tick and cap recovery at the starting health. Keep the recovery below the largest single-tick debit.
- **Negative regression:** a dehydrated stock-route colony currently regains health each tick (assert net positive).
- **Positive regression:** after the fix, the same colony's health is non-increasing while the debit conditions hold.

### F-05 — Medium — Pesticide drift reduces colony health but never taints honey or refuses the lot

- **Where:** `src/farmbench/engine/bees.ts#createApiarySystem` drift branch (`driftHealthLoss` → `healthPct` only); no write to `smokeTaintPct`/`chemicalResidueViolation`; `apiary-quality.ts#honeyGrade` reads only `smokeTaintPct`/`chemicalResidueViolation`.
- **Chain:** `beeDriftExposureFactor` and the 0.1 roll apply `spray_drift_health_loss_points` (5) and `beekeeperFallout`, but the honey grade is derived only from `smokeTaintPct`, moisture, purity and residue flag. A drift exposure therefore never downgrades or refuses the honey (gate 8 anti-laundering partial).
- **Fix:** on `driftHealthLoss > 0` set a bounded `chemicalResidueViolation` (or a dedicated `pesticideTaintPct`) on the entry and let `honeyGradeFromHiveState` / `honeyGrade` consume it so `processing` grade + `apiarySaleBlocked` follow.
- **Negative regression:** a drift-exposed colony's `honeyGrade` stays A/B and `chemicalResidueViolation` remains false (assert the gap today).
- **Positive regression:** after the fix, the same exposure produces a `processing` grade, `honeyResidueViolationActive === true`, and `sell_product` returns `HONEY_RESIDUE_VIOLATION`.

### F-06 — Medium — Moisture and floral purity computed by the winter/storage settlement are dropped

- **Where:** `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage` returns `honeyMoisturePct` and `honeyFloralPurityPct`; `src/farmbench/engine/bees.ts#createApiarySystem` destructures the return but does not write them back onto the entry.
- **Chain:** the settled moisture (`15 + (ambientHumidity−50)×0.08`, clamped) and purity (`92/88/80`) never persist; `apiaryStorageQuality`, `harvestApiaryHoney` and `get_apiary_quality` all fall back to `HONEY_STORAGE_DEFAULTS` (17.5/92). Hot humid weather and poor floral purity therefore never change the lot grade.
- **Fix:** add `honeyMoisturePct: settledMoisture`, `honeyFloralPurityPct: settledPurity` to the returned apiary entry (use the destructured values from `settleApiaryWinterAndStorage`).
- **Negative regression:** after a humid week the entry still reports defaults and the grade is unchanged (assert today).
- **Positive regression:** after the fix, `get_apiary_quality.honeyMoisturePct` reflects the settled value and heavy humidity drops the grade.

### F-07 — Medium — A near-dead colony still fulfils a pollination contract at full unit credit

- **Where:** `src/farmbench/engine/bees.ts#createApiarySystem` `deliveredColonyIds` filter (`entry.colony.population > 0 && entry.colony.healthPct > 0`); `pollinationFactor` uses `effectiveHives` (health-weighted) but contract `fulfilledColonies` is a count, not a weighted credit.
- **Chain:** a colony at 0.01% health and 1 bee passes the delivery gate and is counted as a full `fulfilledColonies` unit; `settlementCents` uses `feeCentsPerHive × fulfilledColonies × feeFactor`, so the crop receives effectively no pollination yet the contract pays near full.
- **Fix:** replace the `healthPct > 0` gate with a published threshold (e.g. `healthPct >= SPLIT_MIN_HEALTH_PCT` or a `MIN_DELIVERY_HEALTH_PCT`) and weight the delivered credit by `population / HIVE_POPULATION_REFERENCE × healthPct / 100` as `effectiveHives` does.
- **Negative regression:** a colony at 1% health with 10 bees counts as a full delivered colony (assert today).
- **Positive regression:** after the fix, that colony fails the delivery gate (or contributes a proportional credit), and `settlementCents` drops accordingly.

### F-08 — Medium — No apiary fire, spill, structural or equipment-ventilation breakdown

- **Where:** no apiary branch in `src/farmbench/engine/safety-system.ts` / `emergency-response.ts` / `dairy-operations.ts` incidents; `manageBeesCleanStorage` is the only storage action; `ventilate_storage` aliases `clean_storage` (`registry-livestock-bees.ts`).
- **Chain:** the dairy `clean_spill`/`repair_fire` incident model has no apiary analogue. A brittle/blocked store cannot fail, a spill cannot be triggered or cleaned, and hive equipment breakdown has no state mutation or repair cost.
- **Fix:** add an apiary incident seam (fire/spill/breakdown) with a `create` action + `clean_spill`/`repair` action priced from a published constant, and mutate colony health/honey/lots; mirror the dairy `consumeDairyIncidentTick` pattern. Until then this failure class is explicitly **not implemented**.
- **Negative regression:** no public call can create an apiary fire or spill (assert absence of any apiary incident code path).
- **Positive regression:** after implementing, a spill sets `apiaryIncident` state, debits colony health, and a paid clean clears it once-keyed.

### F-09 — Medium — `retire_enterprise target=apiary` writes invalid settled contracts and drops apiary book value

- **Where:** `src/farmbench/tools/registry/diversification.ts` `retire_enterprise` apiary branch; `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts`.
- **Chain:** the branch maps every accepted contract to `status:'settled', fulfilledColonies:0` without `settlementCents`/`settlementKind`, so `assertApiaryContracts` throws (`settled pollination contract … has invalid settlement`) on the next `validateState`. It also removes `state.apiary`/`apiarySeams` with no ledger write-off (the apiary asset stays on the ledger) and leaves honey inventory lots untouched.
- **Fix:** in the retire branch, cancel accepted contracts through the shared cancel path (`cancel_contract` logic including once-keyed deposit refund) or settle each with `settlementKind:'booking'` and `settlementCents = round(fee × colonyIds.length × POLLINATION_BOOKING_FEE_SHARE)`; post a `losses`/`apiary` write-off for the retired colony values; and either keep or dispose the honey lots with an explicit outcome.
- **Negative regression:** call `retire_enterprise target=apiary` with an accepted contract and run `validateState` → invariant throws (assert today).
- **Positive regression:** after the fix, retire returns OK, contracts are valid settled histories, and the ledger balances with a posted write-off.

### F-10 — Medium — No colony-to-colony Varroa transmission

- **Where:** `src/farmbench/engine/bees.ts#updateColony` uses only its own `colony.miteLevel`; `createApiarySystem` never aggregates nearby load.
- **Chain:** `stats.apiary` is a flat array with no drifts between entries; `MITE_SEASONAL_GAIN` compounds per colony only. A neglected colony cannot seed a neighbour's mites, so "spread to nearby colonies" is refuted.
- **Fix:** in `createApiarySystem`, add a bounded cross-colony term (e.g. `miteLevel` += small share of the mean of same-field or same-yard colonies above the threshold, clamped) applied before `updateColony`.
- **Negative regression:** raise one colony's mite load to 1.0 and tick — neighbours' `miteLevel` is unchanged (assert today).
- **Positive regression:** after the fix, neighbours' `miteLevel` increases slightly and they cross the 0.5 threshold sooner.

### F-11 — Low — `place` treats any supplied briefing seam as a planned move (free, stressless move)

- **Where:** `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesPlace`: `const planned = briefing.seam !== undefined || movePlan !== undefined;` and `planDistanceKm = movePlan?.distanceKm ?? 0`.
- **Chain:** passing `fieldId`/`siteKind`/`standPlanId` to `place` sets `planned = true` (zero `hiveMoveStress`) and `moveCost = null` (free) without a `plan_move` record, though the `plan_move` action is documented as the briefing.
- **Fix:** require an actual `hiveMovePlans` record (or a named stand plan) for the zero-stress / zero-cost path; otherwise apply the unplanned move stress and reposition cost.
- **Negative regression:** `place` with `siteKind:'yard'` and no plan is free and stressless (assert today).
- **Positive regression:** after the fix, the same call incurs the unplanned stress and cost unless a `plan_move` id exists.

### F-12 — Low — Observation gaps: missing `enablingTool`, no winter-risk alert, dead `springSurvivors` term

- **Where:** `src/farmbench/engine/bees.ts#apiaryAlerts` (`apiary:smoke`, `apiary:siting`, `apiary:queen`, `apiary:feed`, `apiary:withdrawal` carry no `enablingTool`); `deriveWinterRisk` reads `entry.springSurvivors <= 0` but only survivors are stamped, so the term is unreachable.
- **Chain:** alerts without `enablingTool` do not resolve to a recovery tool; `get_apiary_quality.winterRisk` is computed but never surfaced as an alert; the `springSurvivors` term cannot fire (survivors ≥ 1).
- **Fix:** add `enablingTool` to the five alerts (`manage_bees action=clean_storage`/`reposition`/`requeen`/`feed`/`get_apiary_quality`), add `apiary:winter-risk` for `high`, and either remove the dead `springSurvivors` term or define it as `colony.population <= 0`.
- **Negative regression:** confirm the alerts carry no `enablingTool` today; `deriveWinterRisk` never returns `high` from a zero survivor count.
- **Positive regression:** after the fix, every alert resolves an enabling tool and a high winter risk raises an alert.

### F-13 — Low — Direct-charge bee chores post no labour cost except the >8-per-phase overtime

- **Where:** `src/farmbench/tools/livestock/registry-livestock-bees.ts#withApiaryChoreCount` and `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts` handlers (`feed`, `treat`, `requeen`, `split`, `reposition`, `clean_storage`, `water`, `place`).
- **Chain:** `BEE_CHORE_HOURS` is used only for availability (`beeChoreWorkerAvailable`); the handlers post material costs (syrup, dose, queen, split, wage-based reposition) but not the chore labour, except the `> APIARY_CHORE_PHASE_CAP` overtime key.
- **Fix:** post `BEE_CHORE_HOURS[chore] × loadedWageCentsPerHour()` (or an explicit `apiaryChoreLabourCents`) on successful direct-charge chore handlers, once per phase key.
- **Negative regression:** `feed` on an existing syrup lot posts no `labor`/`professional_fees` debit (assert today).
- **Positive regression:** after the fix, each direct-charge chore adds its bounded labour posting.

### F-14 — Low — `sell_product` is hidden when the apiary empties, stranding a honey lot

- **Where:** `src/farmbench/tools/registry.ts#availableToolsForState`; `hasDomain(state,'apiary')` in `src/farmbench/engine/active-domains.ts` is `state.apiary.length > 0`.
- **Chain:** after winter loss or `retire_enterprise` empties `state.apiary`, `sell_product` is no longer admitted (unless livestock or value-added stock exists), even though a harvested `honey_extracted` lot is still in inventory.
- **Fix:** admit `sell_product` when `state.inventory` contains a `honey_extracted` lot (not only while `state.apiary.length > 0`).
- **Negative regression:** empty `apiary`, one honey lot -> `availableToolsForState` omits `sell_product` (assert today).
- **Positive regression:** after the fix, `sell_product` is admitted by inventory presence and the lot settles.

## Resolved since prior audit

Prior `prompt_results/` reports are historical; each previously-reported finding is re-checked against current source.

| Prior id | Prior finding | Status now (current evidence) |
|---|---|---|
| F-01 | Paid pollination unreachable | **Still open** — re-verified: every offer requires a farm field, `pollinationContractIsInternal` always true (now F-01) |
| F-02 | Oversupply discount not applied by sell_product | **Still open** — re-verified: `honeyOversupplyDiscountForSale` only used in `markets-specialty.ts` (now F-02) |
| F-03 | Neighbour honey trade bypasses grade/standing | **Still open** — re-verified: `trade_with_neighbour` uses `neighbourPriceCents` only (now F-03) |
| F-04 | +1 health/tick masks debits | **Still open** — `bees.ts#updateColony` still `Math.min(100, health + 1)` (now F-04) |
| F-05 | Drift does not taint honey | **Still open** — drift branch only subtracts `healthPct` (now F-05) |
| F-06 | Moisture/purity returns dropped | **Still open** — `createApiarySystem` destructures neither (now F-06) |
| F-07 | Near-dead colony fulfils contract | **Still open** — `population > 0 && healthPct > 0` unchanged (now F-07) |
| F-08 | No fire/spill path | **Still open** — no apiary incident code path (now F-08) |
| F-09 | No breakdown/ventilation model | **Still open** — `ventilate_storage` still aliases `clean_storage` (now F-08) |
| F-10 | `sell_product` hidden on empty apiary | **Partially resolved** — apiary exemption now exists (`hasDomain('apiary')`), but still false once `state.apiary.length === 0`; recorded as F-14 |
| F-11 | Observation gaps | **Partially resolved** — `apiaryAlerts` now sets `enablingTool` on water/mite/feed/starvation/split; smoke/siting/queen/feed/withdrawal still missing it (now F-12) |
| F-12 | Dead `springSurvivors` term, stale anchors | **Still open** — `springSurvivors` still unreachable; anchors `deriveSplitReady`/`HIVE_SITE_CONSTRAINTS` still absent (now F-12) |
| F-13 | No colony-to-colony Varroa spread | **Still open** — no cross-colony aggregation (now F-10) |
| F-14 | Chore labour not posted | **Still open** — only >8 chore overtime is posted (now F-13) |
| F-15 | `retire_enterprise` invalid apiary settlement | **Still open** — unchanged mapping to settled with no settlement data (now F-09) |

## New this pass

- **F-11** (`place` free/stressless move via briefing seam) — not reported previously.
- Confirmed implementations that resolved earlier prompt-anchor drift: `apiary-gates.ts#splitGate` (`deriveSplitReady` absent), `foundation-seams.ts#HIVE_SITE_KINDS` (`HIVE_SITE_CONSTRAINTS` absent), `apiary-booking-fee.ts#pollinationSettlementOnceKey` live.
