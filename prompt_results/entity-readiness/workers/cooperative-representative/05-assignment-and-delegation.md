# Stage 5 — Task assignment, review and delegation

Persona/seed: co-op representative, `farmbench-audit-coop-01`, `standard`, default opening farm, 365-day/4-phase horizon. Method: source-only; no runtime probe.

## Requirement

Verify a `coop_contract` delivery validates counterparty, commodity, quantity and standing before mutating state; `ORG_OWNER_ID` governs who may commit the farm; a rejected delivery rolls back without moving inventory or minting a premium; alias keys normalise; no caller-supplied premium overrides contract truth.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass (validation) | source-verified |
| Effective | Partial | source-verified (COOP-M6, COOP-M7) |
| Observable and recoverable | Pass | source-verified |
| Settled and durable | Pass (structure) | source-verified |
| Repeatable and economical | Partial | source-verified |

## End-to-end trace

- **Public tool/action and schema.** `deliver_to_coop` (`domain: 'community'`, `action: 'deliver_to_coop'`, `phase: 'M/A/E'`, generated schema admits `lotId`/`lot_id`, `bushels`/`quantity` through description-derived keys and alias expansion). `normalizeToolArgKeys`/`aliasExpandedSchema` admit snake/camel spellings; dispatcher `validateToolArgs` runs on normalized args.
- **Registration and availability predicate.** `communityToolEntries` order 84.5; no hidden state predicate. Membership is a handler-level precondition (`PRECONDITION_FAILED` + `enablingTool: 'join_coop'` when `state.extendedSystems.coop === undefined`).
- **Handler validation order** (`community.ts#deliver_to_coop` lines 518–747): lot lookup / `UNKNOWN_LOT`; `unit === 'bu'` / `VALIDATION_ERROR`; `bushels` finite, >0, ≤ lot.quantity / `INSUFFICIENT_INVENTORY`; membership / `PRECONDITION_FAILED`; `counterpartyKind(COOP_DELIVERY_BUYER_ID) === 'coop_buyer'` / `WRONG_COUNTERPARTY`; `#buyerStandingBlock` / `BUYER_SUSPENDED`; `#neighbourSaleBlock` / food-safety codes; severe-moisture gate / `ELEVATOR_REJECTED`; capacity / `SLOT_FULL`; positive quote / `INVALID_SALE`. Caller `standing`/`premium`/`price`/`priceCentsPerBu` → `ignoredArgs`.
- **Engine mutation.** Only after all gates: `sellSpotLot` consumes the lot and posts cash; `postLedgerEntry` posts patronage cash + equity; `mirrorNeighbourStanding` moves neighbour standing/reputation; `coop.deliveredBushels`/`patronizedBushels`/equity increment; booking removed.
- **Scheduler/Night caller.** None for the delivery action itself (synchronous); Night `applyDeliveryWindowMisses` handles unfulfilled bookings.
- **Persisted state and invariants.** Dispatcher commits `result.state` only after `assertStateInvariants` and `assertNoCatalogReferences`; rejection envelopes keep `state` unchanged and expose `stateHashBefore` when no mutation occurred.
- **Observation/alert.** Result data includes `counterpartyKind`, `standingBand`, `premiumEligible`, `ignoredArgs`, `coopEquity`, `enablingTool` hints on refusals.
- **Ledger/NAV settlement.** `buildSettlementTicket` + `sellSpotLot` + two patronage postings, all balanced; `postLedgerEntry` rejects unbalanced entries; cash recomputed from `accountBalanceCents`.
- **Exact source symbols.** `community.ts#deliver_to_coop`, `#mirrorNeighbourStanding`, `#neighbourSaleBlock`; `dispatcher.ts#invokeToolCore` (validation, invariants, rejection), `#assertSourceDerivedArgs`; `registry-types.ts#normalizeToolArgKeys`; `negotiation.ts#counterpartyKind`; `delegation.ts#ORG_OWNER_ID`, `#canSupervise` (only used by `#donate`); `lender.ts#lienSaleGuard`, `#lienSaleStatusForLot` (absent from `deliver_to_coop`).

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| Counterparty validated before mutation | source-verified | `counterpartyKind(...) !== 'coop_buyer'` → `WRONG_COUNTERPARTY` | Confirmed |
| Commodity validated | source-verified | `unit === 'bu'`, positive quote; but channel `crop_ids` not checked | Partial (COOP-M6) |
| Quantity validated | source-verified | finite, >0, ≤ inventory, ≤ capacity | Confirmed |
| Standing validated | source-verified | `#buyerStandingBlock`; premium band gate | Confirmed (COOP-H1 for authority) |
| `ORG_OWNER_ID` governs farm commitment | source-verified | applied in `#donate` only; co-op tools have no `actingAs` gate | Refuted (COOP-N2, low impact) |
| Rejection rolls back | source-verified | all gates return early with unchanged state; dispatcher invariant gate | Confirmed |
| Alias keys normalise | source-verified | `stringArgAny(lotId, lot_id)`, `numberArg(bushels, quantity)`, `normalizeToolArgKeys` | Confirmed |
| Caller premium cannot override truth | source-verified | `ignoredArgs`; quote from `spotQuoteForLot` + catalog premium | Confirmed |
| Lien-aware gate applied | source-verified | absent from `deliver_to_coop`, present in spot/direct/contract outlets | Refuted (COOP-M7) |

## Findings

- COOP-M6 (Medium) — crop list and delivery slot ignored.
- COOP-M7 (Medium) — lien sale gate skipped.
- COOP-M1 (Medium) — same-day booking not required.
- COOP-N2 (Low) — owner-authority gate absent on co-op commitment (single-operator benchmark limits impact).

## Verdict

**Partially functional.** Validation and rollback are real and caller economics are ignored, but commodity/slot and lien gates are missing and the advertised booking requirement is unenforced.
