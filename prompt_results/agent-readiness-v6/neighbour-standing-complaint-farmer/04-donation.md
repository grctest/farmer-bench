# Donation

**Scope:** `resolveDonationLot` retires one lot once and changes standing without minting cash.

Audit context: seed `scenario-farm-year`, ruleset `realism_v1`, opening `farm-year-1y`, horizon 365 days / `yearIndex` 0, no runtime probe.

## Verdict

**Partial — the donation outlet is live, replay-safe within a day, cash-free and NAV-neutral; however, product standing is quantity-blind and a partially donated lot can accumulate fresh standing on later days.**

`donate` resolves one inventory lot, runs the shared consumption gate and the settlement/lien guard, reduces the lot once, records a derived transfer id in `extendedSystems.foodBank`, and applies a bounded standing gain through the canonical neighbour/reputation mirror. A replayed same-lot, same-day gift is rejected by `DUPLICATE_DONATION`. The economic behavioural gaps are that the 8-point product gain does not depend on quantity and the transfer id embeds the day, so the same large lot can be tipped in tiny amounts across days to ratchet standing toward 100 at negligible cost. `get_community`'s `pricedStanding` also diverges from the scoring neutralizer below standing 50.

## Gate evidence matrix

| Gate | Result | Evidence | Source | Class |
|---|---|---|---|---|
| Exposed | pass | `donate` (order 87) in `communityToolEntries`, provider-visible, phase `M/A/E`, requires `neighbourId`; `actingAs` owner/supervisor gate is explicit | `src/farmbench/tools/registry/community.ts:1415-1650`; `src/farmbench/tools/registry.ts:508` | source-verified |
| Reachable | pass | Food bank (3.1 km) and town (2.5 km, within the 5 km buffer) exist; the opening field can yield bushel lots, which pass traceability via `harvestReport` | `src/farmbench/catalog/data/community/neighbours.json`; `src/farmbench/engine/community.ts:96-106`; `src/farmbench/engine/food-safety.ts:463-486` | source-verified |
| Executed | pass | `donate` resolves the lot via `resolveDonationLot`, validates quantity and daily capacity, runs `lotConsumptionBlock ?? neighbourSaleBlock` and `lotSettlementGuard`, reduces quantity/value once, then `commitDonation` records the receipt and applies standing. No cash account is credited for product gifts | `src/farmbench/tools/registry/community.ts:1440-1545`; `src/farmbench/engine/community.ts:267-328`, `:306-325` | source-verified |
| Effective | pass (with cap) | Product gift adds up to 8 standing (cash: 2 + amount/25,000, capped 12); cumulative donation points are capped at 100; the donation gain is mirrored into `reputation`; donated points are neutralized in `environmentalQualityBreakdown.standingCents` | `src/farmbench/tools/registry/community.ts:352-413`, `:1540-1560`; `src/farmbench/engine/scoring.ts:656-680` | source-verified |
| Observable | pass | `get_community` returns `donations`, `intake` (cap/reset), `donationRules`, per-neighbour `donatedPoints` and `pricedStanding`; `donate` returns `transferId`, `standingGain`, `receiptLine` | `src/farmbench/engine/community.ts:457-547`; `src/farmbench/tools/registry/community.ts:1540-1580` | source-verified |
| Recoverable | pass | Refusals carry specific codes and enabling tools (`INVALID_COUNTERPARTY`, `NO_AUTHORITY`, `DUPLICATE_DONATION`, `INTAKE_CAPACITY_EXCEEDED` + `end_day`, safety codes, settlement codes) | `src/farmbench/tools/registry/community.ts:279-345`, `:1486-1530` | source-verified |
| Settled & durable | pass | Receipts and `donationStandingPoints` persist through the Night reset (`resetFoodBankIntake` carries them); `assertFoodBankIntake` validates cap, day, receipt uniqueness and neutralizer bounds | `src/farmbench/engine/community.ts:328-345`; `src/farmbench/engine/state/invariants-community.ts:75-143`; `src/farmbench/engine/finance/lifecycle-night.ts:20-28` | source-verified |
| Repeatable & economical | **fail (partial)** | Same-day same-lot replay is refused, but `deriveDonationTransferId` includes the day (`donation-<year>-<day>-<neighbour>-<sourceId>`), so re-donating a remainder on a later day is allowed; product standing gain is fixed at 8 regardless of quantity. A 100-unit lot tipped 1 unit/day reaches the 100-point cap in ~7 days for almost no value; a single whole-lot gift earns only 8 | `src/farmbench/engine/community.ts:267-278`; `src/farmbench/tools/registry/community.ts:1540-1560`; `src/farmbench/tools/registry/community.ts:352-413` | source-verified |

## End-to-end trace

| Trace field | Evidence |
|---|---|
| Public tool / action / schema | `donate` (`neighbourId`/`neighbour_id`/`recipient` required; optional `product`/`productId`, `lotId`/`lot_id`, `quantity`/`qty`, `amountCents`/`amount`, `actingAs`/`operator`/`operatorId`) |
| Registration & availability | `communityToolEntries` order 87; provider-visible; phase `M/A/E`; no state `available` predicate; catalogue kind is validated in-handler (`DONATION_COUNTERPARTY_KINDS`) |
| Dispatcher path | `TOOL_REGISTRY` → `availableToolsForState` → `validateToolArgs` (requires neighbour) → `invokeTool` |
| Handler | `donate` in `src/farmbench/tools/registry/community.ts:1415-1650`; helpers `donationPreconditions` (`:279`), `commitDonation` (`:352`), `disposeRefusedLotForDonation` (`:231`) |
| Engine mutation | `resolveDonationLot` (`engine/community.ts:306`) → `donationOutletDecision` (`:280`) → `sharedOutletLotBlock` (`food-safety.ts:1016`) → inventory reduction (`registry/community.ts:1515-1535`) → `commitDonation` → `mirrorNeighbourStanding` |
| Scheduler / Night caller | `resetFoodBankIntake` each Night via `communityComplaintsNight` (`engine/finance/lifecycle-night.ts:15-28`) |
| Persisted state / invariants | `extendedSystems.foodBank` (`FoodBankIntakeState`: `dailyCapUnits`, `remainingUnits`, `donationStandingPoints`, `donations`); `neighbour.standing`; `assertFoodBankIntake`, `assertCommunity` |
| Observation / alerts | `get_community` (`donations`, `intake`, `donationRules`, `neighbours[].pricedStanding`); `communityObservationBlock`; `donate` response receipt fields |
| Ledger / NAV | Product gifts post no cash entry; cash gifts debit `charity` and credit `cash`; donation points are subtracted from NAV-priced standing in `environmentalQualityBreakdown` (`scoring.ts:656-680`) |
| Exact source symbols | `resolveDonationLot`, `donationOutletDecision`, `deriveDonationTransferId`, `commitDonation`, `resetFoodBankIntake`, `FOOD_BANK_DAILY_INTAKE_CAP_UNITS`, `DONATION_COUNTERPARTY_KINDS` |
| Evidence class | source-verified; no runtime probe |

## Traced gaps

- **NSC6-05 (Medium, new): daily re-donation of a partial lot and quantity-blind standing.** `deriveDonationTransferId` embeds `clock.day`, so the replay guard only covers one day; `commitDonation` grants 8 points regardless of `quantity` or lot value. A partially donated lot remains in inventory with reduced quantity and value, so the agent can repeat 1-unit gifts on successive days for 8 points each up to the 100-point cap. That contradicts the "one lot once" / "duplicate donations cannot mint credit" intent.
- **NSC6-07 (Low, new): `get_community.pricedStanding` differs from scoring below baseline.** `pricedStandingPoints` subtracts `min(donated, max(0, standing - 50))` (`engine/community.ts:445-455`), so a neighbour at standing 40 with 20 donated points reports `pricedStanding: 40`. `environmentalQualityBreakdown` instead uses `max(0, standing - min(donated, standing))` → 20 (`scoring.ts:656-680`). The read model therefore understates the complaint-driven NAV write-down once donations have been received.
- **NSC6-09 (Low, new): explicit `lotId` ignores `product`.** `resolveDonationLot` returns `state.inventory.find(lot.id === lotId)` without checking `productId` (`engine/community.ts:306-325`). `donate` then records the caller's `productId` on the `DonationRecord` (`registry/community.ts:1555-1575`), while retiring the resolved lot. A mislabelled receipt is possible (no cash or quantity exploit; `transferId` still uses the real lot id). Separately, a full donation sets `quantity: 0` and `valueCents: 0` but does not remove the lot row.

## Findings referenced

- NSC6-05 (Medium): quantity-blind daily re-donation of a partial lot.
- NSC6-07 (Low): `get_community` `pricedStanding` vs scoring neutralizer mismatch.
- NSC6-09 (Low): explicit `lotId` ignores caller `product` on the receipt; zero-quantity lot row remains.

