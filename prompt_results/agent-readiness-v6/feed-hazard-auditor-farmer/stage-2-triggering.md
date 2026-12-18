# Stage 2 — Triggering: does `feed` refuse dangerous rations?

**Stage verdict: Partially functional.** The refusal path itself is live and source-verified (F1/F2/F3 from the prior audit are resolved): a moldy or copper-toxic lot returns `FEED_HAZARD_REFUSED` with `hazard`/`assay`/enabling tool and unchanged state; `moldRisk` takes `max(assay, caller)`, so a caller cannot relabel a clean lot; `feedSafetyAction` is in the provider key table and `manage_feed_safety` is named in the description. The remaining gap is that the opt-in arguments the handler reads are absent from the exported schema (FH-04).

## Evidence matrix

| Public tool / action | Registration & availability | Handler | Engine mutation | Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| `manage_livestock action=feed` (schema args: `components`, `rationId`, `inventoryLotId`, `quantityKg`, `bunkCmPerHead`, `transitionDays`, `moldRisk`) | `livestockToolEntries` order 81, phase M/A/E, `available: livestock.length>0` | `manageLivestock` → `feedLivestock` | debits component lots, stamps `herd.feedLot`/`feedQuality`, applies hazard `healthPenalty`/`valueFactor`, posts vet ledger on copper | Night tick re-reads `herd.feedLot.feedLotId` | `feedReserveKg`, `feedReserveValueCents`, `feedLot` seam; quantity integer check L576-586 | `FEED_HOLD` / `FEED_HAZARD_REFUSED` rejection codes in result data | feed value haircut reaches NAV via reserve value | `tools/livestock/registry-livestock.ts#feedLivestock` L540-999; `livestock.ts:92-101` | source-verified |
| `manage_livestock action=manage_feed_safety` | followup registry `manage_feed_safety`/`feed_safety` | `feedSafetyFollowup` | hold/release/dispose/replace on `inventory[]` | n/a | `quarantined`, `hazardAssay` on lot | `sample` reports assay | dispose posts `losses`/`inventory` | `registry-livestock-followups.ts#feedSafetyFollowup` L1318-1491 | source-verified |

## Trigger trace (source-verified)

1. **Lot resolution.** `lotIndex = state.inventory.findIndex(lot.id === lotId); lot = state.inventory[lotIndex]` (L543-544). No caller-supplied assay is taken from the `feed` args — the assay comes from persisted state.
2. **Physical hold.** `isLotQuarantined(lot)` → `FEED_HOLD` with `enablingTool: 'manage_livestock'`, `action: 'manage_feed_safety'` (L564-575). This is a real, state-owned gate, not a notice (helper `livestock-depth.ts#isLotQuarantined` L499-502).
3. **Quantity integrity.** `Number.isSafeInteger(quantityKg) && quantityKg>0 && quantityKg<=lot.quantity` (L576-586) — integer kg, no fractional mint.
4. **Abrupt switch.** `rationChanged` compares prior `feedLot.components` with requested components/rationId; `abrupt = rationChanged && transitionDays < 7` (L676-696). 7-day transitions settle without the acidosis penalty.
5. **Assay authority (F2 resolved).** `lotAssay = feedSafetyAssay(lot)` (L697), where `feedSafetyAssay` (`livestock-depth.ts:468-497`) returns `lot.hazardAssay` when present, else derives 'contaminated' at moisture ≥18% or quality ≤0.4, 'suspect' at ≥14% or ≤0.7. `moldRisk = max(assayRisk, callerRisk)` (L704-713): a caller `'none'` cannot lower a lot assay, and a caller `'moldy'` still registers even on a clean lot. Caller-supplied `moldRisk` that differs is echoed as ignored (L714-719).
6. **Hazard verdict.** `assessFeedHazard({speciesId, productId, moldRisk, abruptSwitch})` (`livestock-ration.ts#assessFeedHazard` L375-428) returns `MYCOTOXIN_RISK` (moldy: healthPenalty 8, valueFactor 0.4; suspect: 2/0.7), `COPPER_TOXICITY` (12/0.5) via the feed-composition catalog or `ration.forbidden`, `ACIDOSIS_RISK` (4/0.85), `SPECIES_CROSS_USE` (1/0.8), or a calm result.
7. **Refusal (F1 resolved).** If `allowHazard !== true` and (`assayRisk === 'moldy'` or `hazard.code === 'COPPER_TOXICITY'`), return `PRECONDITION_FAILED` with `rejectionCode: 'FEED_HAZARD_REFUSED'`, `hazard`, `hazardNote`, `moldRisk`, `assay`, `enablingTool: 'manage_livestock action=manage_feed_safety'`, and the **unchanged** `state` (L726-745). The screener's refusal edge is therefore live.
8. **Copper dose (F1/F2).** With `allowHazard:true`, `assessCopperPoisoning` → `applyCopperPoisoning` posts a vet-cost ledger debit and stamps withdrawal (L746-793). See FH-05 for the missing head-loss write-off.
9. **Ration completeness / hidden opt-ins.** `evaluateRation` completeness is checked at L640-675; `rationPolicy`, `allowIncompleteRation` and `allowHazard` are read at L646-657/L727/L747 but are not in the generated provider schema for `manage_livestock` (FH-04). A schema-driven agent cannot express these alternatives even though the dispatcher accepts them.
10. **Persisted seam.** On success, `feedQuality` and `feedLot` are stamped with `sourceId`/`feedLotId`, `components`, `rationId`, `phase`, bunk and abrupt-change dates (L962-989); the Night tick later re-derives the hazard from the referenced lot, not from the caller's label.

## Non-destructive rejection

The `FEED_HOLD`, `FEED_HAZARD_REFUSED`, `INSUFFICIENT_INVENTORY`, `UNKNOWN_PRODUCT` and ration-completeness branches all return the original `state` object unchanged (L564-575, L627-636, L651-675, L730-745, L879-887). No cash, inventory or herd mutation occurs on refusal. **Pass.**

## Bottom line

Refusal is fully wired at the handler; the only open defect in this stage is the schema omission (FH-04). Finding IDs: FH-04; F1/F2/F3 remain resolved.
