# Findings and fixes — `neighbour-hansen`, NPC `npc-hansen`

All findings below are **source-verified** (current files/symbols). No runtime probe was performed, so no finding claims a runtime outcome. Severity scale: Critical / High / Medium / Low as defined in the prompt. The prior files in this folder were read only as historical leads; the `NF-01..NF-06` caveat in the prompt refers to the original findings-index IDs, which differ from the post-remediation acceptance-test IDs that reuse `NF-01..NF-14` (see [verification.md](verification.md)).

## Severity summary

| ID | Severity | Title | Stage(s) |
|---|---|---|---|
| `NF2026-01` | **High** | Shared-elevator NPC bookings saturate the default receiving key; `schedule_delivery` cannot book at `elevator`/`spot_elevator` | 2, 3, 4 |
| `NF2026-02` | **High** | Equipment lend/borrow records a loan but moves no machine capacity | 3, 4, 7 |
| `NF2026-03` | **Medium** | No explicit neighbour-notification action; only a drift-hold gate exists | 4, 5 |
| `NF2026-04` | Low | Neighbour is not classified by `counterpartyKind` and has no static `COUNTERPARTY` key | 1, 5 |
| `NF2026-05` | Low | `trade_with_neighbour` has no standing precondition or refusal | 4 |
| `NF2026-06` | Low | Hansen farm cannot receive a donation, so `donate` cannot repair its standing | 4, 5 |
| `NF2026-07` | Low | Water setback is advisory-only (no live spray gate) | 4, 5 |

---

## NF2026-01 — High: NPC bookings saturate the default elevator receiving key

- **Evidence (source-verified)**: `src/farmbench/engine/competitor-arena.ts#competitorBookedUnits` returns 35%×5,000 = 1,750 for npc-hansen; `#elevatorSlots` (~110-149) computes `bookedUnits = Math.min(5000, Σ all four NPC contractor shares)` = `min(5000, 1750+1000+2750+500=6000)` = **5,000** for every slot, assigning each day to a single rotating `ownerId` but pooling *all* NPC units into every day. `src/farmbench/tools/registry/logistics.ts#competitorQueueBuForDay` (~282-291) sums `slot.bookedUnits` for the due day → 5,000. `schedule_delivery` (~1346-1379) refuses when `already + npcBooked + bushels > receivingCapacityBu(...)`. `src/farmbench/catalog/data/grain-handling/receiving.json` gives `elevator`/`spot_elevator` 5,000 bu/day (`ELEVATOR_DAILY_BU_CAP` 5000). Result: **any** positive booking at the default destination is `SLOT_FULL`; only larger-cap destinations (`processor` 8,000, `coop_contract`/`feed_mill` 6,000) leave 1,000–3,000 bu headroom.
- **Committed-artifact corroboration**: `tests/unit/entity-readiness/workers-neighbour-farmer.test.ts` NF-06 (~323-352) expects a 2,500-bu booking to return `OK` with 5,000 NPC bu booked — source arithmetic proves this expectation cannot hold under current `elevatorSlots`. The test was not run.
- **Why High**: an advertised shared-capability (booking elevator slots in the contested arena) is dead at the primary key; NPC competition consumes 100% of default headroom regardless of which NPC owns the day, and standing/booking order never affects access.
- **Exact fix**: in `src/farmbench/engine/competitor-arena.ts#elevatorSlots`, price `bookedUnits` from the *day's assigned owner* only — e.g. `const owner = ownerBookedUnits[index % ownerBookedUnits.length]; bookedUnits = Math.min(ELEVATOR_DAILY_CAPACITY_UNITS, owner?.bookedUnits ?? 0)` — instead of the pooled `reduce`. Keep `farmBookedUnits` carry-over and the 5,000 cap. Update the `#get_elevator_slots` / `observe-views.ts` capacity readouts to use the same per-day value (they already read `slot.bookedUnits`, so no second change). Then align the committed test fixture to the same arithmetic.
- **Positive regression**: on a slot owned by `npc-hansen` (1,750 booked), `schedule_delivery bushels=2500` to `elevator` returns `OK` and writes `farmBookedUnits=2500`.
- **Negative regression**: `schedule_delivery bushels=4000` on the same slot returns `SLOT_FULL` with `npcBookedBu=1750`, `nextAvailableDay` set, and no scheduled row or slot mutation.

## NF2026-02 — High: equipment lend/borrow moves no machine capacity

- **Evidence (source-verified)**: `src/farmbench/tools/registry/community.ts#share_equipment` (~1255-1259) stamps `onLoanTo: neighbourId` on the lent machine and persists a `CommunityEquipmentLoan`; `#return_equipment` (~1332-1341) clears it. But a source-wide search shows `onLoanTo` is read only by `src/farmbench/engine/state/invariants-community.ts` (~184-191) and presentation files (`_elysia/.../observation.ts`, `protocol.ts`). `src/farmbench/engine/scheduler/capacity.ts` machine-availability predicates (~227-233 `isTruckMachine`, ~375, ~422) check `condition`, `outOfService`, grounding, delivery — never `onLoanTo`. The `borrow` branch (~1213, ~1255) requires an *owned* `machineId`, pays a fee and appends a loan row but adds no machine to `state.machinery.machines`.
- **Why High**: the tool advertises "Lend a specific owned machine to a neighbour, or borrow one" with a due day, but the farm can still bind the lent machine to its own work orders and gains no capacity from borrowing. Caller fee is correctly ignored and the loan is durable, so the *bookkeeping* is real while the *capacity effect* is dead — materially misleading and economically exploitable (lend a machine, keep using it, collect the published rate).
- **Exact fix**: (1) in `src/farmbench/engine/scheduler/capacity.ts`, add `&& machine.onLoanTo === undefined` to every machine-eligibility predicate used by slot computation and auto-dispatch (~229-233, ~375, ~422), so a lent machine cannot be bound; (2) in `src/farmbench/tools/registry/community.ts#share_equipment`, for `direction='borrow'`, append a borrowed `MachineState` (deterministic id, condition from the loan, `onLoanTo` = owner's neighbour id or a `borrowedFrom` marker) so the farm actually gains a bindable machine, and have `return_equipment` remove it. Keep the `MACHINE_ON_LOAN` duplicate guard and the derived fee.
- **Positive regression**: lend the tractor → `get_action_capacity`/`activate_work_order` reports it unavailable and a bind attempt returns a specific refusal; borrow → a new machine appears and can be bound to a field order.
- **Negative regression**: an overdue/unreturned loan leaves the lent machine unavailable and the borrowed machine absent, with standing gain 0 (already coded at ~1350); duplicate lending leaves cash and inventory unchanged.

## NF2026-03 — Medium: no explicit neighbour-notification action; only a drift-hold gate

- **Evidence (source-verified)**: the "notify before spraying" duty has no tool or persisted seam. `get_drift_risk` (`src/farmbench/tools/registry/community.ts` ~1904-1969) is a read-only advisory; `spray_field` (`src/farmbench/tools/registry/field-work.ts` ~392-416) hard-holds when `sprayDriftDecision` returns `HOLD` (risk > `SPRAY_DRIFT_RISK_TOLERANCE` 0.25); `applySprayDriftComplaints` (`src/farmbench/engine/crop-interventions.ts` ~344-437) files a complaint from seeded geometry. There is no `notify_neighbour` tool, no `sprayNotice` record, and no standing gain for advance notice. Goodwill is recoverable only after the fact via `respond_to_complaint`, trade, or (for food_bank/town) donation.
- **Why Medium**: the safety *outcome* (holding a risky spray, then a priced complaint) is live, but the persona's explicit duty is not expressible, so an agent cannot take the precautionary action the scenario describes. This is a partial mechanic / material agent friction, not a core-loop blocker.
- **Exact fix**: add a `notify_neighbour` entry in `src/farmbench/tools/registry/community.ts#communityToolEntries` (phase M/A/E, domain community) that validates the neighbour id and field/crop, persists a `sprayNotice` seam keyed `notice-<neighbour>-<year>-<day>-<field>` on `extendedSystems`, and grants a small bounded standing delta through `mirrorNeighbourStanding`; then in `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints`, skip or discount the drift roll when a fresh notice for the same neighbour/field/day exists. Add the action key to `src/farmbench/tools/input-schema-fallbacks.ts#COMMUNITY_COUNTERPARTY_ARG_KEYS` and a result code to `tool-codes.ts#TOOL_RESULT_CODES`.
- **Positive regression**: notify Hansen, then spray downwind → `SPRAY_DRIFT_COMPLAINT` probability drops (or no complaint), standing shows the notice gain in `get_reputation`.
- **Negative regression**: a duplicate notice for the same neighbour/field/day returns `DUPLICATE_NOTICE` with unchanged state; an unknown neighbour returns `UNKNOWN_NEIGHBOUR`.

## NF2026-04 — Low: neighbour is not classified by `counterpartyKind`

- **Evidence (source-verified)**: `src/farmbench/engine/reputation.ts#COUNTERPARTY` (~16-40) has `elevator`, `elevatorStaff`, `processor`, `coop`, `coopContract`, `beekeeper`, etc. but no neighbour key; neighbour reputation uses the dynamic `neighbour:<id>` key (`#recordCommunityReputation` ~444-458). `src/farmbench/engine/negotiation.ts#counterpartyKind` (~32-58) returns `coop_buyer`, `npc_farm` (for `npc-*`), `buyer`, `supplier`, `landlord`, `labour`, else `unknown` — so `neighbour-hansen` is `unknown`. `counterpartyKindForNeighbour` (`community.ts` ~113-119) exists but only returns the donation class (`food_bank`/`community`/`ineligible`), so `get_reputation` reports `counterpartyKind: 'ineligible'` for the Hansen farm.
- **Exact fix**: extend `CounterpartyKind` in `negotiation.ts#counterpartyKind` with `'neighbour'`, classify ids starting `neighbour-` or `neighbour:` as `neighbour` before the `unknown` fall-through, and add a `COUNTERPARTY.neighbourFamily` accessor (or document the dynamic `neighbour:<id>` key as the canonical family) in `reputation.ts`. Keep `npc-hansen → npc_farm` and co-op ids → `coop_buyer` unchanged.
- **Positive regression**: `counterpartyKind('neighbour-hansen') === 'neighbour'` and `get_reputation` reports the neighbour kind.
- **Negative regression**: `counterpartyKind('npc-hansen')` stays `npc_farm`, `counterpartyKind('coop_contract')` stays `coop_buyer`.

## NF2026-05 — Low: `trade_with_neighbour` has no standing precondition or refusal

- **Evidence (source-verified)**: `src/farmbench/tools/registry/community.ts#trade_with_neighbour` (~887-1160) validates neighbour id, kind, product, integer quantity, cash/inventory and grade gates, but never `neighbour.standing`. A hostile neighbour (<15 standing) trades at a worse multiplier yet still trades, so the "worst relations" branch never produces a refusal.
- **Exact fix**: publish a threshold (e.g. `NEIGHBOUR_TRADE_MIN_STANDING`) in `src/farmbench/engine/community.ts`, and in the handler return a specific `RELATIONSHIP_REFUSED` code with `enablingTool: 'respond_to_complaint'`/`'trade_with_neighbour'` when `communityStandingBand(neighbour.standing) === 'hostile'`, before any cash/inventory mutation. Keep the normal standing-adjusted terms for non-hostile bands.
- **Positive regression**: after complaints drive Hansen to standing 10, `trade_with_neighbour action=sell` returns `RELATIONSHIP_REFUSED` with unchanged cash/inventory; after `respond_to_complaint` lifts it above the threshold, the same trade succeeds.
- **Negative regression**: standing 50 trade returns `OK` with the published multiplier; invalid quantity/kind still returns their own codes.

## NF2026-06 — Low: Hansen farm cannot receive a donation

- **Evidence (source-verified)**: `src/farmbench/engine/community.ts#DONATION_COUNTERPARTY_KINDS` (~94-97) is `['food_bank','town']`; `#counterpartyKindForNeighbour` (~113-119) returns `ineligible` for a `farm`. `donate` (~1392-1441) therefore returns `INVALID_COUNTERPARTY` for `neighbour-hansen`. The docs (community-welfare, tool descriptions) deliberately scope donations to food bank/town, so this is partly a product boundary — but it removes `donate` as a relation-repair lever for the Hansen neighbour (Stage 8 asks for "respond to complaint, donate, fair trade" as repair actions).
- **Exact fix**: either (a) add `farm` to `DONATION_COUNTERPARTY_KINDS` with a separate published cap/standing-gain (not the food-bank 1,000-unit intake cap) and map it in `counterpartyKindForNeighbour` to a new `neighbour` class, or (b) if the food-bank-only boundary is intentional, keep the engine and clarify the `donate`/`get_community` descriptions to say donations target food bank/town only and point farm-relation repair to `respond_to_complaint`/`trade_with_neighbour`. Do not alter the no-cash-mint receipt or donation-point neutralization.
- **Positive regression (if a)**: donating a sound on-farm product lot to Hansen records a receipt, debits the lot, posts no cash mint and raises standing visible in `get_reputation`.
- **Negative regression**: an out-of-cap or replayed donation still returns `INTAKE_CAPACITY_EXCEEDED`/`DUPLICATE_DONATION` with unchanged state; a `water_body` neighbour stays `INVALID_COUNTERPARTY`.

## NF2026-07 — Low: water setback is advisory-only

- **Evidence (source-verified)**: `src/farmbench/engine/community.ts#waterSetbackGate` (~916-952) returns `WATER_SETBACK_VIOLATION` when distance < 30 m, but a source-wide caller search finds it only in `get_drift_risk` (`src/farmbench/tools/registry/community.ts` ~1961). `spray_field`'s hard gate (`field-work.ts` ~392-416) uses `sprayDriftDecision` only, so a spray inside the setback is not blocked. Note this concerns `neighbour-creek` rather than Hansen, so it is a cross-neighbour caveat.
- **Exact fix**: in `src/farmbench/tools/registry/field-work.ts#spray_field` handler, immediately after the drift-hold block, call `waterSetbackGate(state, fieldId)` and, when `violation` is true, return `WATER_SETBACK_VIOLATION` with `code`, `distanceM`, `requiredM` and `enablingTool: 'spray_field'` before any chemical consumption. Register/echo the code in `tool-codes.ts`.
- **Positive regression**: spraying a field with `distanceToWaterM = 20` is refused; `get_drift_risk` shows the same violation.
- **Negative regression**: a compliant field (`distanceToWaterM ≥ 30`) sprays normally; the advisory readout remains unchanged.

---

## Resolved since prior audit (do not re-report as open)

Re-verified against current source; these were listed as resolved in the prompt's post-remediation notes and are confirmed true:

1. **`communityTermsMultiplier` is applied by `trade_with_neighbour`.** `src/farmbench/tools/registry/community.ts#neighbourPriceCents` (~177-186) uses it for buys and `communityStandingMultiplier` for sells; the sell bushel branch applies the standing multiplier to the grade-adjusted quote (~1030-1036). Standing-adjusted terms are real, not advisory.
2. **Standing authorities are named exports with live callers.** `src/farmbench/engine/credit.ts#lenderStandingTermFactor` (~902) is called in `finance.ts` (~458), `finance/lending-night.ts` (~77) and the finance tool (~1474); `src/farmbench/engine/reputation.ts#regulatorStandingView` (~492) is called in `observe-views.ts` (~6055).
3. **`TOWN_DONATION_MAX_DISTANCE_KM` bounds town donations.** `src/farmbench/engine/community.ts#TOWN_DONATION_MAX_DISTANCE_KM` (104, =5) is checked in `src/farmbench/tools/registry/community.ts#donationPreconditions` (~291-306) with `INVALID_COUNTERPARTY`.
4. **Drift complaint chain is live (original NF-01 safety half).** `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints` (~344-437) → `#sprayComplaintMagnitude` → `src/farmbench/engine/community.ts#recordDriftComplaintAtMagnitude` → `#recordNeighbourComplaint` → `#adjustNeighbourStanding`, with `spray_field` holding above tolerance (`field-work.ts` ~392-416). The *notification* half remains `NF2026-03`.
5. **NPC farm is seeded and its 35% contractor share and slot occupancy are load-bearing (post-remediation test NF-03/NF-05/NF-06).** `competitor-arena.ts#competitorState`, `#competitorBookedUnits`, `#elevatorSlots`; `logistics.ts#competitorQueueBuForDay` gates booking. The saturation defect is `NF2026-01`.
6. **Equipment share fee is engine-derived, loan is persisted and return closes it (post-remediation test NF-01/NF-04).** `community.ts#share_equipment`/`#return_equipment`, `customWorkRevenueCents`, `CommunityEquipmentLoan`, `invariants-community.ts` loan checks. The *capacity* half remains `NF2026-02`.
7. **Reputation mirrors standing and observation shows the chain.** `community.ts#mirrorNeighbourStanding` → `reputation.ts#recordCommunityReputation`; `communityObservationBlock`/`communityAlerts` wired in `observe-views.ts`.

Nothing in this audit was written to source, tests, catalogs, config or `lat.md/`.
