# Stage 5 — Task assignment, review and delegation

**Verdict:** Partially functional · **Evidence class:** source-verified · **Runtime probe:** not performed

## Scope

Verify a `coop_contract` delivery validates counterparty, commodity, quantity and standing before mutating state; that `ORG_OWNER_ID` governs who may commit the farm; rejected deliveries roll back; aliases normalize; caller premium cannot override contract truth.

## Evidence matrix

| Gate | Public tool / action | Registration / schema | Handler | Engine mutation | Night / scheduler | Persisted state / invariants | Observation / alert | Ledger / NAV / scoring | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Counterparty | `deliver_to_coop` | phase `M/A/E` | `counterpartyKind(COOP_DELIVERY_BUYER_ID) === 'coop_buyer'`, `buyerStandingBlock` (`registry/community.ts:575-593`) | none before gates | - | - | refusal echoed | none | source-verified |
| Membership | `deliver_to_coop` | as above | **only `coop === undefined`** (`:561-569`) | - | - | - | `PRECONDITION_FAILED { enablingTool: join_coop }` | - | source-verified |
| Commodity | `deliver_to_coop` | as above | **no `crop_ids` check**; `spotQuoteForLot` prices any lot with a quote | - | - | - | - | - | source-verified |
| Unit / quantity | `deliver_to_coop` | schema `lotId, lot_id, bushels, quantity` | unit must be `bu` (`:544-553`); quantity bounded by lot | `sellSpotLot` consumes inventory | - | `inventory` | `INSUFFICIENT_INVENTORY` / `VALIDATION_ERROR` | ledger | source-verified |
| Standing / premium | `deliver_to_coop` | as above | premium from neighbour band; caller `standing/premium/price/priceCentsPerBu` listed in `ignoredArgs` (`:571-574`) | price derived by engine | - | - | `ignoredArgs` echoed | cash | source-verified |
| Authority | `deliver_to_coop` | as above | **no actingAs check**; `donationPreconditions` (`:250-270`) does require `ORG_OWNER_ID`/`canSupervise` | - | - | - | - | - | source-verified |
| Rollback on reject | `deliver_to_coop` | as above | every gate returns `{ state }` unchanged before `sellSpotLot` | none on reject | - | inventory/ledger unchanged | specific codes | none | source-verified |
| Alias normalisation | `deliver_to_coop` | `normalizeToolArgKeys` (`registry-types.ts:354-402`) | `lot_id`→lotId; `stringArgAny(input,'lotId','lot_id')`, `numberArg('bushels', numberArg('quantity', ...))` | - | - | - | - | - | source-verified |
| Booking binding | `schedule_delivery` | phase `M/A/E`, `deliveryWithinHours` | optional in `deliver_to_coop` (COOP-M1) | consumes booking if present | - | `scheduled` | `bookingCleared` | - | source-verified |

## Findings

- Rejections are non-destructive: every guard returns the unmodified `state` before any inventory or ledger write, with specific codes (`UNKNOWN_LOT`, `INSUFFICIENT_INVENTORY`, `PRECONDITION_FAILED`, `BUYER_SUSPENDED`, `SLOT_FULL`, `ELEVATOR_REJECTED`, `SALE_REQUIRES_LIEN_RELEASE`, etc.).
- Caller-supplied premium/standing/price are recorded in `ignoredArgs` and never applied; the settlement price is engine-derived and `priceIsStateDerived=true`.
- **Defects:** missing active-membership gate (COOP-C2), missing `crop_ids` check (COOP-H5), no acting-as authority (COOP-L2), and no required booking (COOP-M1).
- No work-order or scheduler assignment is created by a co-op delivery; `deliver_to_coop` is a synchronous sale. That matches the prompt's "synchronous actions mutate state" branch.
