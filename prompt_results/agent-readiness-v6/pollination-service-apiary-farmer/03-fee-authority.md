# 3. Fee authority

**Stage verdict: partially functional — the authority is engine-derived and caller-immune, but
the paid revenue path is unreachable (PS-02, Critical).**

The calibrated fee, seeded offer band, deposit posting, settlement math and once-keyed ledger
entries are all live as source. The problem is reachability: `accept_contract` requires the bound
`fieldId` to exist in `state.fields`, and `pollinationContractIsInternal` treats every such field
as the farm's own internal pollination service. Every public acceptance therefore sets
`direction: 'internal'`, posts no deposit and settles no cash. The offers still advertise
`feeCentsPerHive`, and the profit-opportunity lever advertises "rent your colonies out for bloom".

## Evidence matrix

| Gate | Public tool / action | Schema / registration | Handler | Engine mutation | Scheduler / Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `manage_bees` `offers` | `fieldId`/`cropId` optional; no caller fee argument in the closed schema | `pollinationOffers` | read-only; computes `feeCentsPerHive` | — | offer fields include `feeCentsPerHive`, `maxHives`, `settlementRisk`, `counterparty*` | offer payload advertises the fee | none | `src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers` | source-verified |
| Exposed | `manage_bees` `accept_contract` | `offerId`, `hiveCount`, `fieldId`; closed schema rejects a caller `feeCentsPerHive` key | `manageApiaryContracts` accept branch | creates contract; posts deposit only if `internalPollination` is false | Night settle at `endDay` | `feeCentsPerHive`, `feePosted`, `feeDepositCents`, `direction` persisted | response includes `feePosted`, `feeDepositCents`, `settlementDueDay` | non-internal: debit `cash` / credit `custom_work`; internal: none | `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts` | source-verified |
| Reachable | fee source | `calibratedPollinationFeeCentsPerHive` is an exported engine constant, not a tool argument | `pollinationOfferFeeCentsPerHive(seed, yearIndex)` | computes `0.9..1.1 × calibrated midpoint` | — | fee recorded on the contract | offer fee is in the published band | — | `src/farmbench/engine/calibrated-livestock.ts#calibratedPollinationFeeCentsPerHive`; `src/farmbench/engine/bees.ts#pollinationOfferFeeCentsPerHive` | source-verified |
| Reachable | internal classification | accept requires `boundField = state.fields.find(...)`; `bindingFieldId` must be a farm field | `pollinationContractIsInternal(state, { fieldId })` | returns `true` for every accepted public contract | — | `direction: 'internal'`, `feePosted: false`, `feeDepositCents: 0` | contract observation reports `contractDirection: 'internal'` | no deposit and no settlement cash | `src/farmbench/engine/bees.ts#pollinationContractIsInternal`; `src/farmbench/tools/livestock/registry-apiary-contracts.ts` (accept branch) | source-verified |
| Executed | settlement | internal status still settles at `endDay` night | `createApiarySystem` contract map | computes `fulfilledColonies`, `feeFactor`, `settlementCents`, `settlementKind` | Night, `completedClock.day >= contract.endDay`, phase `night` | invariant recomputes settlement from kind and fee factor | `deliveryBasis`, `settlementNote`, `pollinationDelivered` | `internalService` forces `nightPayableCents = 0` | `src/farmbench/engine/bees.ts#createApiarySystem`; `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts` | source-verified |
| Effective | non-internal direction branch | — | `bees.ts` settlement branch | `rentedOut = contract.direction === 'rent-out' && !internalService` | Night | direction and settlement persisted | observation reports income vs expense basis | income: debit `cash` / credit `custom_work`; expense: debit `contractor_expense` / credit `cash` | `src/farmbench/engine/bees.ts` settlement (`rentedOut`, `pollinationRevenueCents`, `pollinationCostCents`) | source-verified |
| Effective | caller / channel immunity | closed schema has no fee argument; no handler reads `feeCentsPerHive` from input; no market channel writes `apiaryContracts` | `manageApiaryContracts`; `ledger.ts` | fee comes from the seeded calibrated offer; channel gates are not in this path | — | once keys prevent duplicate postings | caller attestation keys are not read | no fee override exists | `src/farmbench/tools/livestock/registry-apiary-contracts.ts`; `src/farmbench/engine/apiary-booking-fee.ts` | source-verified |
| Observable & recoverable | deadline / rejects | `settlementDueDay`; `STALE_OFFER`, `DUPLICATE_YEAR`, `NO_LIVING_COLONIES`, `OVER_CAPACITY`, `INSUFFICIENT_FUNDS`, `POLLINATION_WINDOW_ELAPSED` | accept branch | no mutation on reject | — | contract not written on reject | error data names reason/enabling tool | no posting on reject | `src/farmbench/tools/livestock/registry-apiary-contracts.ts`; `src/farmbench/tools/tool-codes.ts` | source-verified |
| Settled & durable | booking-fee fallback | — | settlement branch | when `fulfilledColonies === 0`, `settlementKind = 'booking'`, `settlementCents = bookingCents` | Night | `assertApiaryContracts` re-derives `bookingSettlement = round(fee × colonyIds × 0.25)` | `settlementNote` names booking-only | for a non-internal contract the net night payment is zero because the 25% was posted at acceptance | `src/farmbench/engine/apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE`; `src/farmbench/engine/bees.ts` settlement | source-verified |
| Settled & durable | idempotency | — | `postOnceKeyedLedgerEntry` | deposit once, refund once, settlement once | Night | ledger once keys survive state repair | — | `pollinationSettlementOnceKey(contractId, yearIndex)` | `src/farmbench/engine/apiary-booking-fee.ts`; `src/farmbench/engine/ledger.ts#postOnceKeyedLedgerEntry` | source-verified |
| Repeatable & economical | revenue reachability | — | public accept path | every accepted contract is internal | — | no reachable `rent-out` contract exists | offer advertises fee; `visibleProfitOpportunities` advertises colonies for rent | zero pollination fee revenue | `src/farmbench/engine/profit-opportunities.ts#pollination_contract`; `src/farmbench/tools/livestock/registry-apiary-contracts.ts` | source-verified |

## Trace detail

1. **Offer fee.** `pollinationOfferFeeCentsPerHive(seed, yearIndex)` takes the midpoint of
   `CALIBRATED_APIARY.pollinationContractCentsPerHive` (`6500..9000`, midpoint `7750`) and applies a
   seeded `0.9..1.1` bid factor. That is engine-owned; no caller argument and no market channel can
   set it. The resulting offer carries `feeCentsPerHive`.
2. **Acceptance.** `accept_contract` requires `hiveCount` to be a positive safe integer and at most
   `offer.maxHives`. It requires `bindingFieldId = offer.fieldId ?? requestedFieldId` to be
   present, then looks it up in `state.fields`; a missing field returns `UNKNOWN_FIELD`. It then
   computes:
   - `internalPollination = pollinationContractIsInternal(state, { fieldId: bindingFieldId })`
   - `feeDepositCents = internalPollination ? 0 : round(offer.feeCentsPerHive * colonyIds.length * 0.25)`
   - `direction: internalPollination ? 'internal' : 'rent-out'`
3. **Why it is unreachable.** Every field offer is built from `state.fields`, and every accepted
   `bindingFieldId` is validated as a member of `state.fields`. `pollinationContractIsInternal`
   is exactly `state.fields.some(field => field.id === contract.fieldId)`. Therefore
   `internalPollination` is always `true` on the public path. There is no tool argument, catalog
   field or alternative action that creates a contract with an absent or foreign `fieldId`.
   `POL-...` offers cannot be accepted for a neighbor-owned field because the handler rejects it
   with `UNKNOWN_FIELD`.
4. **Settlement.** At `endDay` night, `createApiarySystem` recomputes `bloomOverlapDays`,
   `fulfilledColonies`, `settlementRiskFactor`, `feeFactor`, `settlementKind` and
   `settlementCents`. For a delivered contract it uses
   `max(bookingCents, round(feeCentsPerHive * fulfilledColonies * feeFactor))`; for an undelivered
   contract it uses `bookingCents` and sets `settlementKind: 'booking'`. `nightPayableCents` nets
   out `pollinationDepositPostedCents`. The `direction === 'rent-out'` branch correctly posts
   income (`cash` debit / `custom_work` credit) and the `rent-in` branch posts expense, with cash
   synced from the ledger. That branch is correct but cannot be reached by an agent.
5. **Internal zero leg.** For `internalService`, `nightPayableCents` is forced to `0`; the contract
   is still settled, records `deliveryBasis` and `pollinationDelivered`, and preserves the fee
   fields as observation only. The invariant re-derives the zero settlement from the persisted kind
   and fee factor.
6. **Prior finding guard.** The prior `F100-01` direction defect is resolved: the settlement branch
   checks `contract.direction === 'rent-out'` and posts the income leg with the ledger-derived cash
   balance. Do not re-report it. The still-open defect is the reachability blocker above.

## Stage gates

- Exposed: **yes** — the fee is published on offers and contracts.
- Reachable: **no for cash** — every accepted public contract is classified internal.
- Executed: **yes** — settlement math and once-keyed ledger calls run.
- Effective: **no for fee income** — no reachable revenue leg; **yes for internal crop
  pollination** (see [04-yield-contribution.md](04-yield-contribution.md)).
- Observable & recoverable: **partial** — the readout shows `feeCentsPerHive` for internal
  contracts, even though no fee is paid; this is misleading.
- Settled & durable: **yes for the accounting machinery**; **no for a reachable paid settlement**.
- Repeatable & economical: **no** — the narrow strategy's service revenue is blocked.

## Findings touching this stage

- [PS-02 — Critical](findings-and-fixes.md#ps-02--critical--paid-pollination-rent-out-is-unreachable)
  — paid `rent-out` is unreachable; every public acceptance is internal and cashless.
- [PS-01 — Low](findings-and-fixes.md#ps-01--low--calendar-fallback-has-no-bloom-stand)
  — a calendar-fallback contract can still be accepted on a field with no bloom stand; this would
  become a booking-fee-only stream once `PS-02` is fixed.
- [PS-05 — Low](findings-and-fixes.md#ps-05--low--no-shipped-scenario-or-driver-exercises-the-paid-loop).


---

## Post-remediation status (2026-12-31)

All findings touching this stage are implemented and verified; see the implementation status table in [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31) and the commands in [verification.md](verification.md#post-remediation-verification-2026-12-31).
