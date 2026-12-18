# Findings and fixes — `neighbour-town` (Milltown)

All findings below are **open in current source** and were re-derived from the
tree this run; the prior report in this folder was historical lead only. Evidence
classes are source-verified unless marked otherwise. No runtime probe was run.

| ID | Severity | One-line finding | Status |
|---|---|---|---|
| TWN-C1 | Critical | `share_equipment`→`return_equipment` lend/return loop mints cash, neighbour standing and NAV for any neighbour id including `neighbour-town` | Open |
| TWN-M1 | Medium | Town standing has no priced consumer in any price/terms/service-fee settlement; `get_reputation` discloses a `termsMultiplier` no town path applies | Open |
| TWN-M2 | Medium | `get_reputation('neighbour-town')` (bare catalog id) returns a fabricated neutral 50 record instead of persisted town standing | Open |
| TWN-M3 | Medium | `donate` ignores the schema-admitted `productId` alias and falls through to the cash branch | Open |
| TWN-M4 | Medium | Donation receipts grow without bound and eventually trip the hard 10,000-receipt invariant | Open |
| TWN-L1 | Low | Town and food bank share one daily intake window/cap | Open |
| TWN-L2 | Low | `buildObservation.externalities.neighbours` omits per-neighbour standing band and next enabling tool | Open |

Severity counts: Critical 1, High 0, Medium 4, Low 2.

---

## TWN-C1 — Critical: lend/return equipment loop mints unbounded cash, standing and NAV

**Evidence (source-verified).**
- `src/farmbench/tools/registry/community.ts#share_equipment:1172-1287`: on
  `direction='lend'` it calls `applyCashLedger(..., feeCents, 'custom_work', 'credit')`
  (cash increases, `:1230-1239`), stamps `machine.onLoanTo`, and inserts an
  `on_loan` loan (`:1245-1266`). The only guard is a currently-open loan for the
  same machine (`:1193-1200`); after a return the loan is `returned` and the lend
  can repeat. The fee is `min(5000, customWorkRevenueCents(5000, condition/100))`
  (`:1219-1229`), so a full-condition machine pays 5,000c per cycle.
- `src/farmbench/tools/registry/community.ts#return_equipment:1298-1381`: closes
  the loan, clears `onLoanTo`, and grants `+5` via `mirrorNeighbourStanding` when
  not overdue (`:1347-1368`). There is no minimum elapsed time, no single-grant
  marker and no per-machine/year cycle cap.
- `onLoanTo` is not consulted by scheduler capacity: the only other readers are
  `invariants-community.ts#assertCommunityEquipmentLoans:145-198` and UI
  projections. Lending therefore costs no working capacity.
- The `+5` is not recorded in `foodBank.donationStandingPoints`, so
  `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown:629-653`
  prices it at `STANDING_CENTS_PER_POINT = 400` (`:414`) → +2,000c NAV per cycle,
  on top of the 5,000c cash credit.
- Any real neighbour id is accepted (`:1174-1178`), so `neighbour-town` qualifies.

**Exact fix.**
1. `src/farmbench/tools/registry/community.ts#share_equipment` — hold the fee in
   escrow on the loan (`feeHeldCents`) rather than posting `custom_work`/`cash`
   on lend; add a persisted per-machine-per-year cycle marker and refuse a new
   lend with `LOAN_CYCLE_LIMIT` once a machine has completed a loan in that crop
   year. Honour `machine.onLoanTo` in scheduler capacity
   (`src/farmbench/engine/scheduler/capacity.ts#machineCapabilityVerdict` and the
   work-order resource binding) so a lent machine is genuinely unavailable.
2. `src/farmbench/tools/registry/community.ts#return_equipment` — gate the `+5`
   on `currentAbsoluteDay >= loan.yearIndex*365 + loan.dueDay` and on an unset
   `standingGranted` marker; an early return returns `LOAN_NOT_DUE` with zero
   cash release and zero standing. Release the escrowed fee only on a timely
   return; post a real maintenance/overdue cost otherwise.
3. `src/farmbench/engine/state/invariants-community.ts#assertCommunityEquipmentLoans`
   — validate the new cycle marker and `standingGranted` fields and bound
   cycles per machine-year.

**Positive regression.** Lend machine on day 10 (no cash posted, fee held),
return on day 40 (due) → exactly one 5,000c `custom_work` credit and one `+5`
standing, ledger/NAV balanced; a second lend of that machine in the same year →
`LOAN_CYCLE_LIMIT` with no state change.

**Negative regression.** Ten same-phase lend→return cycles on `neighbour-town`:
after cycle 1, every `return_equipment` returns `LOAN_NOT_DUE` with `standingGain:0`
and no cash release; end cash delta = 0 and NAV standing delta = +5 only. A
forged `feeCents` argument remains echoed in `ignoredArgs`.

---

## TWN-M1 — Medium: town standing has no priced consumer

**Evidence (source-verified).**
- `src/farmbench/engine/community.ts#communityStandingMultiplier:144-146`,
  `#communityTermsMultiplier:152-155` and
  `src/farmbench/engine/reputation.ts#reputationPriceMultiplier:103`,
  `#reputationTermsMultiplier:109`, `#reputationServiceFeeMultiplier:119` are the
  documented price/term levers.
- Live consumers of the reputation levers are `buyer-standing.ts:119-206`,
  `credit.ts:903-904`, `consultation.ts:601-602`, `elevator.ts:1316` and
  `market-sale-paths.ts:631` — all keyed on buyer/processor/lender/vet/etc.,
  never on a `neighbour:` key. `COUNTERPARTY` (`reputation.ts:16-40`) has no town
  member.
- The community multiplier is consumed only by
  `registry/community.ts#neighbourPriceCents:176-186` inside
  `trade_with_neighbour`, but town is refused by `TRADE_COUNTERPARTY_KINDS`
  (`community.ts:99-102`, `registry/community.ts:895-906`); by
  `deliver_to_coop:677-687` for the co-op neighbour; by
  `community.ts#recordDriftComplaintAtMagnitude:1142` as an advisory chain field;
  and by `work-order-planning.ts#pricedSprayStandingMultiplier:546-563`, whose
  row is explicitly `settlementInput:false` and whose neighbour is
  `nearestSensitiveNeighbour` (orchard at 1.2 km, not town at 2.5 km).
- `registry/community.ts#get_reputation:456` nevertheless publishes
  `termsMultiplier: communityTermsMultiplier(neighbour.standing)` for the town.
- The only live valuation of town standing is
  `scoring.ts#environmentalQualityBreakdown:629-653`; donated points are
  subtracted (`:637-649`), so gifts book no NAV credit.

**Exact fix.** Either (a) add a real priced town-facing path: in
`src/farmbench/tools/registry/community.ts`, add a `community_service_sale`
entry that resolves `findNeighbour(state,'neighbour-town').standing` and prices
through `communityStandingMultiplier`, consuming persisted truth; or (b) if the
town is intentionally donation/NAV-conduct-only, change `#get_reputation`'s
neighbour branch (`:437-465`) to publish `pricedEffect:'nav-conduct-only'` instead
of the unapplied `termsMultiplier`, and state the same in the `get_community`
description (`:497`). Update `lat.md/community-welfare.md#Counterparty reputation`
accordingly outside this audit.

**Positive regression.** `get_reputation('neighbour:neighbour-town')` reports an
honest `pricedEffect`; if priced path (a) is chosen, a sale to town pays
`base × communityStandingMultiplier(persisted standing)` and NAV/ledger agree.

**Negative regression.** No handler applies `reputationPriceMultiplier` or
`reputationTermsMultiplier` to any key starting `neighbour:`; a caller-supplied
`termsMultiplier`/`band` argument never changes payable cents or the NAV bucket.

---

## TWN-M2 — Medium: bare neighbour id reports a fabricated neutral score

**Evidence (source-verified).**
- `src/farmbench/tools/registry/community.ts#get_reputation:437-465` only enters
  the neighbour branch when `counterpartyId.startsWith('neighbour:')`. For the
  bare `"neighbour-town"`, it calls `getCounterpartyReputation(state,'neighbour-town')`
  at `:466`, which returns `defaultCounterpartyReputation()` (score 50,
  `lastReason:'no history'`) because the seeded/written key is
  `neighbour:neighbour-town`.
- `scenario.ts#buildStartingState:811-815` seeds only
  `neighbour:${neighbour.id}`; `reputation.ts#getCounterpartyReputation:136-147`
  special-cases only `COUNTERPARTY.landlord`; `reputation.ts#recordCommunityReputation:444-458`
  always writes the prefixed key.
- Result: after a donation moves the town's real standing, the bare-id lookup
  still reports 50 / `no history`.

**Exact fix.** In `src/farmbench/tools/registry/community.ts#get_reputation`,
resolve a bare neighbour id via `findNeighbour(state, counterpartyId)` (or
`community.ts#neighbourReputationKey:1169-1171`) and route it to the same neighbour
branch used for the prefixed id. Optionally add the same normalization in
`src/farmbench/engine/reputation.ts#getCounterpartyReputation` for ids matching a
known neighbour. Mark genuinely unseen keys with an explicit
`source:'unseen'` field instead of silently borrowing neutral.

**Positive regression.** Donate +8 to `neighbour-town`; both
`get_reputation('neighbour-town')` and
`get_reputation('neighbour:neighbour-town')` return the same `score`, `standing`,
`band` and `complaints`.

**Negative regression.** `get_reputation('no-such-party')` returns the neutral
default with `source:'unseen'`, never a neighbour row and never a town band.

---

## TWN-M3 — Medium: `donate` ignores the schema-admitted `productId` alias

**Evidence (source-verified).**
- Provider schema admits `productId`:
  `src/farmbench/tools/input-schema-fallbacks.ts#COMMUNITY_COUNTERPARTY_ARG_KEYS.donate:46-62`
  lists `product` and `productId`; `registry.ts#REQUIRED_TOOL_ARGS.donate:494`
  requires only `neighbourId`.
- Handler reads only `stringArg(input,'product')`
  (`src/farmbench/tools/registry/community.ts#donate:1404`); `trade_with_neighbour`
  at `:908` correctly reads both.
- `registry-types.ts#TOOL_ARG_ALIASES:270-347` maps `product_id → productId` but
  has no `productId → product` mapping, so normalization does not rescue it.
- A `productId`-only call falls into the cash branch and fails
  `VALIDATION_ERROR amountCents` (`:1531-1537`), with no `ignoredArgs` echo —
  violating the ignored-argument policy in `lat.md/tool-domains.md#Ignored argument policy`.

**Exact fix.** Change `registry/community.ts#donate:1404` to
`const productId = stringArgAny(input, 'product', 'productId');`, and echo any
remaining unread product-like key in an `ignoredArgs` field on both success and
rejection payloads.

**Positive regression.** `donate({neighbourId:'neighbour-town', productId:'tomatoes', quantity:10, actingAs:'W-owner'})` consumes the matching lot, returns a
`transferId` and `standingGain`, and reduces `remainingUnits` by 10.

**Negative regression.** `donate({neighbourId:'neighbour-town', amountCents:5000, productId:'tomatoes'})` remains a cash gift only and echoes `productId` in `ignoredArgs`; it never consumes a lot.

---

## TWN-M4 — Medium: donation receipts grow without bound

**Evidence (source-verified).**
- `src/farmbench/tools/registry/community.ts#commitDonation:373-383` appends a
  `DonationRecord` per gift with no trim.
- `src/farmbench/engine/community.ts#resetFoodBankIntake:338-339` explicitly
  carries `donations` and `donationStandingPoints` across every Night.
- `src/farmbench/engine/state/invariants-community.ts#assertFoodBankIntake:92`
  throws when `intake.donations.length > 10_000`; `invariants.ts#assertStateInvariants:193`
  runs it on every tick and dispatch, so crossing the cap bricks subsequent
  state commits. There is no published receipt-cap constant (contrast
  `MAX_COMPLAINT_RECORDS_PER_NEIGHBOUR = 64`, `community.ts:603`).

**Exact fix.** Add `export const MAX_DONATION_RECORDS` to
`src/farmbench/engine/state/community-state.ts`; in
`registry/community.ts#commitDonation` write
`donations: [...(intake?.donations ?? []), record].slice(-MAX_DONATION_RECORDS)`;
change the hard cap in `invariants-community.ts#assertFoodBankIntake:92` to that
same constant; keep replay safety by retaining a bounded `seenTransferIds` set or
by relying on the day+source id so a trimmed record cannot recur within a horizon.
Update the `FoodBankIntakeState` doc comment accordingly.

**Positive regression.** After 1,001 gifts the receipt array holds exactly
`MAX_DONATION_RECORDS` newest rows, `assertStateInvariants` passes and
`get_community` shows the latest history.

**Negative regression.** Replaying the newest `transferId` still returns
`DUPLICATE_DONATION` with no state change; a 365-day max-rate run never exceeds
the published receipt cap.

---

## TWN-L1 — Low: town and food bank share one daily intake window

**Evidence (source-verified).**
- `src/farmbench/engine/state/community-state.ts#FoodBankIntakeState` has a single
  `dailyCapUnits`/`remainingUnits` pair; both `kind==='town'` and
  `kind==='food_bank'` neighbours are admitted by
  `community.ts#counterpartyKindForNeighbour:113-119` and both branches of
  `registry/community.ts#donate` read the same `foodBankIntakeOf(state)`.
- `community.ts#resetFoodBankIntake:333-340` resets one shared cap per Night.

**Exact fix.** Key intake capacity by counterparty kind (or neighbour id) in
`community-state.ts#FoodBankIntakeState` (e.g.
`intakeByKind: Partial<Record<'town'|'food_bank', IntakeWindow>>`, plus a
published `TOWN_DONATION_DAILY_INTAKE_CAP_UNITS`); reset each window in
`community.ts#resetFoodBankIntake`; have `registry/community.ts#donationPreconditions`
and both donate branches read the target kind's remaining units. Keep
`remainingUnits` as a compatibility alias. Extend `communityReport` and
`communityObservationBlock` to expose both caps.

**Positive regression.** A 1,000-unit donation to `neighbour-town` leaves the
food bank's own 1,000 units intact the same day.

**Negative regression.** Exhausting town intake returns
`INTAKE_CAPACITY_EXCEEDED` with `enablingTool:'end_day'` for the town only; a
food-bank donation in the same phase still succeeds.

---

## TWN-L2 — Low: `buildObservation` omits the per-neighbour band and enabling tool

**Evidence (source-verified).**
- `src/farmbench/engine/observe-views.ts#externalitiesView:2158-2184` projects
  `standing`, `distanceKm`, `bearing`, `sensitiveCrop` and donation history for
  each neighbour, but no `band` and no `enablingTool`.
- `src/farmbench/engine/observe.ts#Observation.externalities.neighbours:3233-3250`
  declares the same shape; only the farm-wide `community.band` (an average) is
  present (`:3212-3228`, `community.ts#communityObservationBlock:1501-1528`).
- `get_community`/`get_reputation` do provide `band`, so the gap is localized to
  the compact observation path.

**Exact fix.** In `observe-views.ts#externalitiesView`, add
`band: communityStandingBand(neighbour.standing)` and an `enablingTool`
(`'donate'` for an in-range `town`/`food_bank`, otherwise `'get_community'`) to
each neighbour row; extend the type in `observe.ts:3233-3250`.

**Positive regression.** The observation row for `neighbour-town` shows
`band:'neutral'` (at standing 50) and `enablingTool:'donate'` with `distanceKm:2.5`.

**Negative regression.** An ineligible neighbour row carries no `donate`
enabling tool; the added display fields are never read by settlement or scoring.

---

## Resolved since prior audit (do not re-report as open)

These were verified present in current source and are **not** findings here:

| Item | Current source evidence | Class |
|---|---|---|
| Per-role wage bands | `engine/labour-management.ts#ROLE_WAGE_BAND:133`; `engine/labor.ts#OWNER_OPERATOR_BANDS` | source-verified |
| Overtime multiplier | `labour-management.ts#NIGHT_RESERVE_OVERTIME_MULTIPLIER:174`, used at `:234`; `labor.ts:189`, `labor-system.ts:781` | source-verified |
| `orderHours = 0` at Night | `engine/labor-system.ts:756-758` | source-verified |
| Named-lessor standing in NAV | `engine/lease-shared.ts#NAMED_LANDLORD_ID:9` → `scenario.ts:573,813` → `reputation.ts#landlordReputationKey:161-177` → `scoring.ts:657-660` | source-verified |
| Supplier/buyer standing | `reputation.ts#recordInputSupplierStanding:390-420`; `input-supplier-standing.ts:29`; `buyer-standing.ts#buyerStandingKey:27` | source-verified |
| Certification gates | `labour-management.ts:416-433` (`recordsComplete` via `certificationRecordsComplete`) | source-verified |
| FOR-01 foreman override | `engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE:41`, used at `:343` | source-verified |
| Delegated spend bound | `engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS:68`, enforced at `:891` | source-verified |
| Regulator standing on observation | `reputation.ts#regulatorStandingView:492-515`, attached at `observe-views.ts:6055` | source-verified |

The prompt's remaining caveats were re-verified this run: **TWN-C1, TWN-M1,
TWN-M2, TWN-M3, TWN-M4 and TWN-L1 are all still open** with the evidence above.
