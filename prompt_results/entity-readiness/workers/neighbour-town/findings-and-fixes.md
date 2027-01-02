# Findings and fixes

Re-derived from current source on 2026-12-30 for `prompts/plan-prompt/workers-18-neighbour-town.md`. Evidence class: `source-verified` unless noted. No runtime probe was performed.

Audit parameters: seed `workers-18-neighbour-town`, ruleset `standard`, opening `buildStartingState(catalog)`, horizon 365 days / 1,460 phases.

---

## TWN-C1 — Critical: lend/return equipment loop mints unbounded cash and standing

- **Evidence:** `source-verified`. `share_equipment` (`src/farmbench/tools/registry/community.ts:1195-1318`) credits `feeCents = min(COMMUNITY_EQUIPMENT_SHARE_FEE_CEILING_CENTS, customWorkRevenueCents(COMMUNITY_EQUIPMENT_SHARE_RATE_CENTS, condition/100))` to `custom_work` and `cash` on every `lend`. `return_equipment` (`:1321-1413`) closes the loan and adds `+5` standing via `mirrorNeighbourStanding`. Neither handler enforces a per-day/per-season cap, a cooldown, or a standing ceiling on the pair; `assertCommunityEquipmentLoans` only validates record shape; no Night sweep reads `communityEquipmentLoans`; `machine.onLoanTo` has no capacity consumer (`rg onLoanTo src/` shows only the loan paths and invariant).
- **Impact:** one owned machine can be lent and returned in a loop for **+5,000c cash and +5 standing per cycle**, unbounded, and the machine never leaves field capacity. This is a direct money mint / standing mint.
- **Fix:** in `tools/registry/community.ts#communityToolEntries` (share_equipment/return_equipment handlers), (a) key the share income to a per-machine/per-day (or per-season) idempotency marker so the same machine can earn at most one fee per day, (b) deduct the machine from scheduler capacity while `onLoanTo` is set (`engine/scheduler/capacity.ts` should skip `machine.onLoanTo !== undefined`), (c) cap the standing gain one-time per loan id (mark a `standingCredited` flag on `CommunityEquipmentLoan`, or include `loanId` in the standing writer) and (d) add a Night overdue sweep (`engine/community.ts` + `finance/lifecycle-night.ts`) that docks standing and emits an `EQUIPMENT_LOAN_OVERDUE` notice.
- **Positive regression:** lend a machine to `neighbour-town` → fee posts once; repeating `share_equipment` the same day is refused (`SHARE_ALREADY_CREDITED`); returning the loan adds +5 once and resets capacity; the same machine cannot be re-lent while on loan.
- **Negative regression:** returning an already-returned loan still yields `UNKNOWN_LOAN` with unchanged cash; an overdue loan costs standing and produces a notice; an in-term loan has no penalty.

---

## TWN-M1 — Medium: town standing has no priced consumer

- **Evidence:** `source-verified`. `trade_with_neighbour` rejects `kind: 'town'` via `TRADE_COUNTERPARTY_KINDS = ['farm','beekeeper']` (`engine/community.ts:100-103`; `tools/registry/community.ts:920-937`). `neighbourPriceCents` is only called from that handler. `pricedSprayStandingMultiplier` reads `nearestSensitiveNeighbour` (`community.ts:1151-1168`), which selects `neighbour-creek` at 0.4 km rather than the town at 2.5 km. The only town-standing consumers are `averageCommunityStanding` (agritourism gross revenue, `diversified-enterprises.ts:680-684`) and the NAV conduct book, where donated points are neutralised (`scoring.ts:657-677`).
- **Impact:** a town donation is a pure cost; standing from it does not change any direct price, terms or service fee, and the town cannot be traded with. The "standing changes price/terms" stage is not satisfied for this entity.
- **Fix:** either (a) add a town-specific priced consumer, e.g. a town-permit / municipal service fee priced by `communityTermsMultiplier(neighbour.standing)` in a new `communityToolEntries` action, or (b) publish the town as a `TRADE_COUNTERPARTY_KINDS` member only for `action:'buy'` of selected categories (with a per-day cap), or (c) surface the agritourism-average coupling and remove the claim that each neighbour independently prices. Recommended: (a) an explicit town-permit/service fee so the standing effect is legible.
- **Positive regression:** `get_reputation('neighbour:neighbour-town')` → `termsMultiplier` changes after a complaint/donation, and a town service/permit charge deducts `fee × termsMultiplier`.
- **Negative regression:** a neutral (50) town leaves the fee byte-identical; a donation-neutralised standing point still books no NAV credit.

---

## TWN-M2 — Medium: bare neighbour id on `get_reputation` reports a fabricated neutral score

- **Evidence:** `source-verified`. The neighbour detail branch only triggers when `counterpartyId.startsWith('neighbour:')` (`tools/registry/community.ts:443-470`). Passing the catalog id `neighbour-town` falls through to `getCounterpartyReputation(state, 'neighbour-town')`, which returns `defaultCounterpartyReputation()` (score 50, band neutral) because the seeded key is `neighbour:neighbour-town` (`scenario.ts:807-812`). The result is indistinguishable from a persisted record.
- **Impact:** an agent that addresses the town by its catalog id receives a fabricated neutral score; a hidden standing is masked.
- **Fix:** in `get_reputation` handler, resolve a bare id that matches a `state.neighbours` entry to its `neighbour:<id>` key (and return the community view + `key`), or return `UNKNOWN_COUNTERPARTY {counterpartyId, validKeys}` instead of the neutral default; also publish `key: 'neighbour:<id>'` in `communityReport` rows so the discovery key is explicit.
- **Positive regression:** `get_reputation({counterpartyId:'neighbour-town'})` returns the same score/band as `get_reputation({counterpartyId:'neighbour:neighbour-town'})`.
- **Negative regression:** a truly unknown id still returns the neutral default or `UNKNOWN_COUNTERPARTY` without mutating state.

---

## TWN-M3 — Medium: `donate` ignores the schema-admitted `productId` alias

- **Evidence:** `source-verified`. `COMMUNITY_COUNTERPARTY_ARG_KEYS.donate` admits `productId` (`tools/input-schema-fallbacks.ts:46-60`), and `normalizeToolArgKeys` mirrors `product_id → productId` (`tools/registry-types.ts:354`). The handler reads only `stringArg(input, 'product')` (`tools/registry/community.ts:1445-1446`). With `productId` only, `productId === ''`, so the code falls into the cash branch and returns `VALIDATION_ERROR {amountCents: 0}`.
- **Impact:** a schema-valid product donation fails with a confusing cash-validation error; the agent loses a donation window.
- **Fix:** change the handler read to `stringArgAny(input, 'product', 'productId', 'product_id')` in `tools/registry/community.ts` (`donate` handler), and add `productId` to the `stringArgAny` list in `input-schema-fallbacks.ts` handler-surface metadata so the parity test stays green.
- **Positive regression:** `donate({neighbourId:'neighbour-town', productId, quantity:1, actingAs:'W-owner'})` returns `OK` and retires the lot.
- **Negative regression:** an unknown `productId` returns `INSUFFICIENT_INVENTORY`/`UNKNOWN_PRODUCT` without mutating inventory.

---

## TWN-M4 — Medium: donation receipts grow without bound and eventually break the invariant

- **Evidence:** `source-verified`. `commitDonation` appends to `foodBank.donations` (`tools/registry/community.ts:378-388`) and `resetFoodBankIntake` keeps `previous.donations` (`engine/community.ts:328-344`). `assertFoodBankIntake` throws when `donations.length > 10_000` (`state/invariants-community.ts:91-93`), so after the 10,001st receipt the next `runTick`/`assertStateInvariants` throws `TypeError('foodBank intake state is invalid')` — a harness crash rather than a graceful cap.
- **Impact:** a long multi-season run that donates regularly crashes at the invariant instead of capping history; state corruption.
- **Fix:** in `commitDonation`, trim the receipt list to a published bound (e.g. `slice(-MAX_DONATION_RECEIPTS)`, mirrored in the invariant) or keep a running `donationCount` plus a bounded history; align `assertFoodBankIntake` to the same constant.
- **Positive regression:** after 10,001 donations the state validates, `donationCount` is 10,001, and the history holds the newest window.
- **Negative regression:** replay of the newest `transferId` is still `DUPLICATE_DONATION`; the standing points total is unchanged.

---

## TWN-M5 — Medium: observation withholds the town's band and the next enabling tool

- **Evidence:** `source-verified`. `buildObservation`'s `neighbours[]` rows expose `standing`, `distanceKm`, `bearing`, `sensitiveCrop`, `lastInteractionDay` and `donationHistory` (`engine/observe-views.ts:3116-3151`; `observe.ts:4705-4728`) but no `band` and no `nextEnablingTool`. `get_community` does expose `band`, but an agent that acts from the observation alone sees a raw score and no hint to call `donate`/`respond_to_complaint`. `communityObservationBlock` publishes `donationRules` but no enabling tool.
- **Impact:** material agent friction; a standing change or the donation opportunity is not actionable from the observation.
- **Fix:** add `band: communityStandingBand(neighbour.standing)` and a `nextEnablingTool` (`donate` when eligible, `respond_to_complaint` when `complaints > 0`) to the `neighbours[]` projection in `observe-views.ts`, and add `donationEnablingTool: 'donate'` to `communityObservationBlock`.
- **Positive regression:** the observation row for `neighbour-town` carries `band:'neutral'` and `nextEnablingTool:'donate'`; a complaint row carries `nextEnablingTool:'respond_to_complaint'`.
- **Negative regression:** a farm-kind neighbour (ineligible for donation) is not given `donate` as the next tool.

---

## TWN-L1 — Low: the town and food bank share one daily intake window

- **Evidence:** `source-verified`. `FoodBankIntakeState.remainingUnits` is a single global counter (`engine/state/community-state.ts:58-65`, `community.ts:328-344`); `donationPreconditions` reads it once for every eligible neighbour. A donation to `neighbour-town` and one to `neighbour-foodbank` consume the same 1,000-unit daily pool.
- **Impact:** the town is documented as a separate outlet but cannot receive an independent daily allowance; a food-bank donation blocks a town donation for the rest of the day.
- **Fix:** key the daily cap by `counterpartyKindForNeighbour` (or by neighbour id) in `FoodBankIntakeState`/`resetFoodBankIntake`, and update `assertFoodBankIntake` and `communityReport.intake` accordingly.
- **Positive regression:** donating 1,000 units to the town leaves the food bank's daily cap at 1,000.
- **Negative regression:** the per-kind cap resets at Night and the published `FOOD_BANK_DAILY_INTAKE_CAP_UNITS` remains unchanged.

---

## TWN-L2 — Low: no invariant couples `neighbour.standing` to the `neighbour:<id>` reputation record

- **Evidence:** `source-verified`. `mirrorNeighbourStanding` keeps both stores in step on the normal paths, but `postCustomWorkStanding` (`engine/community.ts:757-774`) writes the reputation key and the neighbour standing independently, and neither `assertNeighbours` nor `assertReputation` checks they agree. `get_reputation` masks the reputation score with `neighbour.standing` (`tools/registry/community.ts:450-468`), so divergence is silent.
- **Impact:** a future single-store writer can leave the two graphs out of sync with no invariant failure.
- **Fix:** add a check to `assertNeighbours`/`assertReputation` (or a dedicated `assertNeighbourStandingMirror`) that for every neighbour `getReputationScore(state, 'neighbour:<id>') === neighbour.standing`.
- **Positive regression:** a state with a diverged mirror is rejected at the invariant hub.
- **Negative regression:** a canonical opening state passes; a zero-delta `adjustNeighbourStanding` leaves the pair untouched.

---

## TWN-L3 — Low: out-of-phase donation reports `INTAKE_CAPACITY_EXCEEDED`

- **Evidence:** `source-verified`. `donationPreconditions` returns `{code:'INTAKE_CAPACITY_EXCEEDED', data:{phase, enablingTool:'end_phase'}}` when `!FOOD_BANK_INTAKE_PHASES.includes(state.clock.phase)` (`tools/registry/community.ts:326-331`) — the same code used for the actual intake cap (`:1531-1545`).
- **Impact:** an agent cannot distinguish a closed window from a full one; the recovery hint is still `end_phase`, so recovery is possible but diagnosis is misleading.
- **Fix:** introduce a distinct `INTAKE_WINDOW_CLOSED` code for the phase branch.
- **Positive regression:** a night-phase donation returns `INTAKE_WINDOW_CLOSED` with `enablingTool:'end_phase'`.
- **Negative regression:** exceeding 1,000 units still returns `INTAKE_CAPACITY_EXCEEDED` with `enablingTool:'end_day'`.

---

## Resolved / not re-reported

The prompt's post-remediation list (`FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`, `regulatorStandingView`, per-role wage bands, overtime multiplier, `orderHours = 0` at Night, named-lessor standing in NAV, supplier/buyer standing, certification gates) remains resolved in the current tree and is not re-reported here.

---

## Implementation status

Implemented and verified on 2027-01-02 (evidence class now includes `runtime-probed`). Every finding below is
**IMPLEMENTED** and covered by `tests/unit/entity-readiness/workers-neighbour-town.test.ts`
(18 tests, 0 failures, 59 assertions) via
`bun test tests/unit/entity-readiness/workers-neighbour-town.test.ts`.

| ID | Status | Files changed | Verification |
|---|---|---|---|
| TWN-C1 | IMPLEMENTED | `src/farmbench/tools/registry/community.ts` (`share_equipment`/`return_equipment`), `src/farmbench/engine/community.ts` (`applyOverdueEquipmentLoanEvents`), `src/farmbench/engine/finance/lifecycle-night.ts`, `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/state/invariants-community.ts` | Loan cooldown (`LOAN_COOLDOWN` on same-day re-lend), `MACHINE_ON_LOAN`, one-shot `standingGain` only after a full held day, capacity skips `onLoanTo` machines, Night overdue sweep docks −2 standing once and emits `EQUIPMENT_LOAN_OVERDUE`. Tests pass. |
| TWN-M1 | IMPLEMENTED | `src/farmbench/engine/community.ts` (`TOWN_PERMIT_BASE_FEE_CENTS`), `src/farmbench/tools/registry/community.ts` (`pay_town_permit`), `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/validity/tool-allowlist.json` | `pay_town_permit` charges `TOWN_PERMIT_BASE_FEE_CENTS × communityTermsMultiplier(standing)` (neutral=1.0, friendly 80=0.97), refuses non-town with `INVALID_COUNTERPARTY`; neutral fee byte-stable. Tests pass. |
| TWN-M2 | IMPLEMENTED | `src/farmbench/tools/registry/community.ts` (`get_reputation`) | Bare `neighbour-town` resolves to the seeded `neighbour:neighbour-town` row (`source: 'community'`, same score/band); unknown id leaves state untouched. Tests pass. |
| TWN-M3 | IMPLEMENTED | `src/farmbench/tools/registry/community.ts` (`donate` reads `product`/`productId`/`product_id`) | `donate({productId:'corn',quantity:2})` succeeds and retires the lot; unknown product returns `INSUFFICIENT_INVENTORY` with state unchanged. Tests pass. |
| TWN-M4 | IMPLEMENTED | `src/farmbench/engine/state/community-state.ts` (`FOOD_BANK_RECEIPT_WINDOW = 500`), `src/farmbench/engine/state/invariants-community.ts`, `src/farmbench/tools/registry/community.ts` (`commitDonation`) | Receipt list sliced to newest 500, lifetime `donationCount` retained, invariant enforces the window; 501st donation keeps valid state. Tests pass. |
| TWN-M5 | IMPLEMENTED | `src/farmbench/engine/observe-views.ts` (`neighbours[]`), `src/farmbench/engine/observe.ts` | Town row carries `band:'neutral'` and `nextEnablingTool:'donate'`; complaint row carries `respond_to_complaint`; ineligible neighbour carries none; community block publishes `donationEnablingTool:'donate'`. Tests pass. |
| TWN-L1 | IMPLEMENTED | `src/farmbench/engine/community.ts` (`donationIntakeRemainingFor`, `resetFoodBankIntake`), `src/farmbench/engine/state/community-state.ts` (`remainingUnitsByNeighbour`) | Per-outlet daily buckets: exhausting the town leaves the food bank's 1,000 units intact; Night reset restores both. Tests pass. |
| TWN-L2 | IMPLEMENTED | `src/farmbench/engine/state/invariants-community.ts` (`assertNeighbourStandingMirror`), `src/farmbench/engine/state/invariants.ts` | Invariant hub rejects a diverged `neighbour:<id>` reputation mirror (`does not match its reputation mirror`); canonical opening state passes; zero-delta adjustment is a no-op. Tests pass. |
| TWN-L3 | IMPLEMENTED | `src/farmbench/tools/registry/community.ts` (`donationPreconditions` phase branch) | Night-phase donation returns `PHASE_NOT_ALLOWED` with `enablingTool:'end_phase'`; intake cap still returns `INTAKE_CAPACITY_EXCEEDED` with `enablingTool:'advance_one_day'`. Reused the canonical dispatcher phase code instead of adding a second window code. Tests pass. |

### Verification commands

- `bun test tests/unit/entity-readiness/workers-neighbour-town.test.ts` → 18 pass, 0 fail (59 expect calls).
- Cross-check `bun test tests/unit/entity-readiness/workers-neighbour-farmer-impl.test.ts` → 22 pass, 0 fail (shared neighbour/equipment code remains green).
