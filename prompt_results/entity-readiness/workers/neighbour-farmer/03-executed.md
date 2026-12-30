# Stages 3, 4, 5 — Standing, shared capacity and trade execution (Executed gate)

Gate: **Executed** — dispatcher validation, normalisation and idempotency route to the real handler; synchronous actions mutate state; no caller-forged values.

## Evidence matrix — stage 3 (standing as credential / reputation)

| Check | Source | Result | Evidence |
|---|---|---|---|
| `COUNTERPARTY` keys | `src/farmbench/engine/reputation.ts#COUNTERPARTY` (16): elevator, elevator-staff, processor, landlord, vet, agronomist, crop_consultant, nutritionist, contractor, beekeeper, workers, regulator, coop, coop_contract, input_supplier | **No neighbour/farm key** | `source-verified` |
| Neighbour reputation key | `neighbour:${id}` via `recordCommunityReputation` (`reputation.ts:444`) and seeding (`scenario.ts:808`) | Persisted per neighbour | `source-verified` |
| `counterpartyKind` classification | `src/farmbench/engine/negotiation.ts#counterpartyKind` (33) | `neighbour-hansen` → `unknown` (only `npc-*` maps to `npc_farm`); NF-03 | `source-verified` |
| `get_reputation` detail | for `neighbour:<id>` returns standing-derived `score`, `band`, `complaints`, `kind`, plus `counterpartyKind: counterpartyKindForNeighbour(neighbour)` | that field is the **donation** class, so a farm reports `ineligible` | `source-verified` |
| `get_reputation` whole graph | `reputationReport(state)` sorted by key | Includes `neighbour:*` keys | `source-verified` |
| Bounded, persisted delta | `adjustNeighbourStanding` clamps 0..100, rounds, writes `lastInteractionYearIndex/Day`; throws on non-finite delta | Bounded | `source-verified` |
| Caller cannot set standing | no tool accepts a raw standing value; deltas come from `complaintStandingDelta`, trade mirror, return +5, donation formulas | — | `source-verified` |
| No hidden friendship credential | relationship is exactly `standing`, `complaints`, `complaintRecords[]`, `lastInteraction*` | — | `source-verified` |

## Evidence matrix — stage 4 (shared capacity / elevator slots)

| Check | Source | Result | Evidence |
|---|---|---|---|
| Shared slot model | `competitor-arena.ts#elevatorSlots` (257): 7-day rolling window, 5,000 units/day | Present | `source-verified` |
| NPC occupancy | `competitorElevatorQueueUnits` (215) = sum of `5000 * contractor_capacity_pct%`, capped at capacity − farm reserve (`floor(5000/(n+1))=1000`) | n=4, sum=120% → 4,000/day, constant | `source-verified` |
| `npc-hansen` share | 35% → 1,750 units/day (leaves 1,000/day for the farm) | Present | `source-verified` |
| Contention / fatigue | occupancy never changes with standing, complaints, booking order, crop or time | **frozen** (NF-09) | `source-verified` |
| Booking enforcement | `schedule_delivery` (`tools/registry/logistics.ts:1371`) rejects with `SLOT_FULL` when `already + npcBooked + bushels > capacity`, returns `nextAvailableDay` | No double-book | `source-verified` |
| Slot mirror | `withFarmSlotReservation` (343) recomputed from `state.scheduled`; `elevatorSlots` re-derives `farmBookedUnits` each refresh | Cannot be forged higher than capacity | `source-verified` |
| Neighbour sale vs slots | `trade_with_neighbour` bu-path calls `sellSpotLot` directly; touches neither `state.scheduled` nor `elevatorSlots` | Bypass (NF-08) | `source-verified` |
| `buildSettlementTicket` use | `tools/registry/community.ts` trade sell (1120) and `logistics.ts` (946, 2128) | Live, persisted state-derived | `source-verified` |

## Evidence matrix — stage 5 (trade validation, delegation of terms)

| Check | Tool / source | Result | Evidence |
|---|---|---|---|
| Neighbour ID validation | `findNeighbour` → `UNKNOWN_NEIGHBOUR` | Real | `source-verified` |
| Kind validation | `TRADE_COUNTERPARTY_KINDS = ['farm','beekeeper']` → `INVALID_COUNTERPARTY` | Real | `source-verified` |
| Product/quantity validation | product must exist in `catalog.products.products`; integer > 0 | Real | `source-verified` |
| Standing precondition | none — no `communityStandingBand` check, no refusal at hostile | **absent** (NF-04) | `source-verified` |
| Handler determines price | no price arg accepted; `neighbourPriceCents` / `spotQuoteForLot` × `communityStandingMultiplier` | No caller mark | `source-verified` |
| Rollback on reject | every reject path returns the original `state` | Non-destructive | `source-verified` |
| Replay idempotency | trade has no once-key; repeated identical sells are separate draws from a real lot (inventory-depleting) | Safe by inventory truth | `source-verified` |
| Owner authority | `donate` requires `actingAs` = `ORG_OWNER_ID` or supervisor (`NO_AUTHORITY`); `trade_with_neighbour`/`share_equipment`/`return_equipment` have no `actingAs` check | Agent-as-owner implicit; inconsistent | `source-verified` |
| Lend/borrow review | `share_equipment` records a `CommunityEquipmentLoan` with `dueDay` (30 days) and direction; `return_equipment` closes it | Reviewable, but no capacity transfer (NF-02, NF-10) | `source-verified` |
| Lend marks machine | `machine.onLoanTo = neighbourId`; read only by the invariant check, by `return_equipment`, and by no capacity consumer | Machine remains usable | `source-verified` |

## Executed verdict

The dispatcher path, validation, persistence and rejection codes are real and non-destructive. **Executed but not effective** for lend/borrow, standing-gated refusal, and shared-slot competition.

