# 4. Pollination

> **Remediation status (2026-12-31): fully functional.** Field-less offers now settle the rent-out fee in cash, and farm-field offers publish `internalService: true` with `feePayableCentsPerHive: 0` (HNY-07). The text below is the original 2026-12-28 audit snapshot.

**Stage verdict: partially functional** — discovery, acceptance, reservation, seam binding, bloom
overlap evidence and settlement are implemented and live, but the public surface can only bind
farm-owned fields, which forces every contract to `direction:'internal'` and pays no fee (HNY-07).
The offers list advertises a per-hive fee that cannot be collected.

## Evidence matrix

| Gate | Public tool / action | Schema / registration | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `manage_bees` `offers` | `apiary.ts` order 82 `apiary` `M/A/E`; input `fieldId`/`cropId` | `manageApiaryContracts` offers branch (contracts:247) → `pollinationOffers` (45) | read-only | none | reads `fields[].cropStand`, `apiary`, `apiaryContracts`, `neighbours` | returns `offerId`, `yearIndex`, `startDay`, `endDay`, `feeCentsPerHive`, `maxHives`, `fieldId`, `cropId`, `requiredHives`, `settlementRisk`, `counterparty*` | none | `pollinationOffers`, `requiredHivesPerAcre` | source-verified |
| Exposed | `manage_bees` `accept_contract` | input `offerId`, `hiveCount`, `fieldId`; provider schema admits all three (`offerId`, `hiveCount`, `field_id`) | accept branch (contracts:412) | creates `apiaryContracts` entry, binds colony seams, reserves live `colonyIds`, posts booking deposit for non-internal | `createApiarySystem` Night settlement at `endDay` | `apiaryContracts[]`; `assertApiaryContracts` (invariants-livestock.ts:761); `apiarySeams` | observation contract fields (`observe-views.ts:6858`), `inspect_contracts` | debit `cash` / credit `custom_work` for a non-internal booking deposit; internal: 0 | `pollinationDepositOnceKey`, `pollinationDepositPostedCents` | source-verified |
| Exposed | `manage_bees` `inspect_contracts` | read action | branch (contracts:240) | read-only | — | returns `apiaryContracts ?? []` incl. `settlementKind` | contract status/settlement | none | `manageApiaryContracts` | source-verified |
| Exposed | `manage_bees` `cancel_contract` | input `contractId` | branch (contracts:307) | drops contract + field seams, refunds deposit once | — | `apiaryContracts`; invariants | `CONTRACT_CANCELLED` | debit `custom_work` / credit `cash` once-keyed | `pollinationDepositRefundOnceKey` | source-verified |
| Executed | delivery evidence | Night `createApiarySystem` (bees.ts:1665-1750) | contracts accrue `bloomOverlapDays`/`standFloweringDays` on Nights inside the window; `floweringFieldIds` from `cropStand.stage` | writes overlap counters | Night every tick | `apiaryContracts[].bloomOverlapDays` etc. | `deliveryBasis` string | none | `pollinationDeliveredRiskFactor` (bees.ts:523) | source-verified |
| Executed | settlement | Night at `endDay` | `fulfilledColonies` = live, seamed, non-failed, pollination-sensitive, same crop, overlap>0; `feeFactor = (1-dock)*forage*coverage*riskFactor`; `settlementCents` floored at booking | writes `status:'settled'`, `settlementKind`, `settlementCents` | Night | settled contract retained; invariant re-derives `settlementCents` | `settlementNote`, `deliveryBasis`, `pollinationDelivered` | non-internal: `cash`/`custom_work` once-keyed; internal: no cash | `pollinationSettlementOnceKey`, `createApiarySystem` | source-verified |
| Effective | crop yield effect | — | `effectiveHives` (bees.ts:876), `rentedHivesForField` (904), `pollinationFactor` (747) | flowering-stage yield factor in `agronomy.ts:1323-1450` | `agronomy` Night tick | `forageDearthTicks`, seam | observation `forageIndex`/`bloomCalendar` | crop yield at harvest | `canonicalPollinationFactor`, `pollinationFactor` | source-verified |
| Effective | standing | — | `derivedApiaryBuyerStanding` (specialty-contracts.ts:137) | counts delivered vs missed contracts, residues, forced treatment | every tick via `withDerivedApiaryStanding` | `apiary[].buyerStanding` | observation `buyerStanding` band | honey sale buyer band / cap | `derivedApiaryBuyerStanding` | source-verified |
| Reachable | fee path |  |  | **always internal** because `accept_contract` requires a `state.fields` id (HNY-07) | — | — | offers advertise `feeCentsPerHive` | no cash | `pollinationContractIsInternal`, `accept_contract` | source-verified |

## Trace detail

- **Offer discovery**: `pollinationOffers` builds windows from `state.fields[].cropStand` at 50%/70%
  GDD (`gddForDay`, `stageForGdd`), falling back to the catalog nectar season when no crop field
  matches. `observationOnly` is set when the window precedes today; the accept path rejects
  `observationOnly` and any window with `startDay <= today` (`POLLINATION_WINDOW_ELAPSED`).
- **`hiveCount` / `maxHives`**: `maxHives` is the count of live, unreserved colonies;
  `hiveCount > offer.maxHives` → `OVER_CAPACITY`.
- **`requiredHivesPerAcre`**: published from `CROP_POLLINATION` (pumpkin 1, canola 0.5, soybean 0.25,
  etc.); `requiredHives = ceil(acres × requiredHivesPerAcre)`; coverage = `min(1, fulfilled/required)`.
- **Reserved colonies**: `isColonyReservedForPollination` blocks split/dispose/sell while accepted;
  `activePollinationContractColonyIds` excludes reserved colonies from `harvestCapacityPreview`.
  This is the trap in HNY-07: a cashless internal contract still blocks honey harvesting for its
  whole window.
- **Contract windows / delivery**: `contractBloomSpray` derives bloom-spray evidence from a persisted
  active/complete `spray_field` work order in the window, not from a caller label.
- **Missed-contract standing**: `derivedApiaryBuyerStanding` counts a contract as missed when
  `pollinationDelivered !== true` and the window end passed; no separate missed-contract notice is
  emitted.
- **Fee settlement**: `bookingCents = round(fee × colonyIds.length × 0.25)`; delivered contracts use
  `max(bookingCents, round(fee × fulfilled × feeFactor))`. `nightPayableCents` is forced to 0 when
  `internalService` (always true here). `pollinationSettlementOnceKey` makes it idempotent.
- **Open gates**: HNY-07 (fee unreachable); the internal-only contract also makes the documented
  "rent-out" flow dead.

## Status

- Exposed: **yes** (all contract actions admitted; `fieldId`/`hiveCount`/`offerId` present).
- Reachable: **yes** (offers + accept reachable on day 1 with established colonies).
- Executed: **yes** (offer → accept → overlap → Night settle → invariant).
- Effective: **no for fee income** (HNY-07); **yes for crop pollination** when a crop exists.
- Observable/recoverable: **partial** (offers advertise an unreachable fee; no missed-contract notice).
- Settled/durable: **yes** for persisted contract terms and invariants; cash leg is dead.
- Evidence class: `source-verified`; no runtime probe.

