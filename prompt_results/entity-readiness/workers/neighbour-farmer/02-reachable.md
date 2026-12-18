# Stage 2 — Reachable (phase/domain gates, prerequisites, opening state)

Persona: seed `farmbench-audit-neighbour-hansen-01`, standard ruleset, default home-place farm, 365-day horizon. All rows **source-verified**.

## Evidence matrix

| Gate check | Public tool/action | Registration / availability predicate | Handler / enabling state | Exact source symbol | Evidence | Result |
|---|---|---|---|---|---|---|
| Agent can read neighbour identity from opening | `get_community`, `get_reputation` | phase `'*'`, no `available`, no `prerequisite` | opening state seeds neighbours via `createNeighbourState` | `src/farmbench/tools/registry/community.ts#communityToolEntries`; `src/farmbench/engine/scenario.ts#buildStartingState` | source-verified | Pass |
| Trade reachable in working phases | `trade_with_neighbour` | phase `M/A/E`, no `available` gate | needs a neighbour row and a catalog product; both present at opening | `src/farmbench/tools/registry/community.ts` (~881) | source-verified | Pass |
| Lend/borrow and return reachable | `share_equipment`, `return_equipment` | phase `M/A/E`, no gate | needs an owned machine (`state.machinery.machines`) and a neighbour; both at opening | `src/farmbench/tools/registry/community.ts` (~1166, ~1292) | source-verified | Pass |
| Complaints reachable both ways | `file_complaint`, `respond_to_complaint`, `get_drift_risk` | `M/A/E` for mutations, `'*'` for read | `respond_to_complaint` needs a persisted complaint record or complaint notice; night/spray create them | `src/farmbench/tools/registry/community.ts` (~1616, ~1772, ~1904); `src/farmbench/engine/community.ts#applyCommunityComplaintEvents` | source-verified | Pass |
| Donation reachable | `donate` | phase `M/A/E` | requires `actingAs` = `ORG_OWNER_ID` or a supervisor, an eligible neighbour kind, phase in `FOOD_BANK_INTAKE_PHASES`; all satisfiable at opening for food_bank/town | `src/farmbench/tools/registry/community.ts#donationPreconditions` (~274) | source-verified | Pass (but Hansen farm ineligible — `NF2026-06`) |
| Shared slots reachable | `get_elevator_slots` | foundation read, phase `'*'` | `state.competitors.elevatorSlots` seeded by `createCompetitorArenaState` at opening | `src/farmbench/tools/registry/foundation.ts#get_elevator_slots`, `#elevatorSlotReport`; `src/farmbench/engine/competitor-arena.ts#createCompetitorArenaState` | source-verified | Pass |
| No caller-forged values needed to arrive | all community tools | `availableToolsForState` filters by phase, `available`, `prerequisite`, external-labor, livestock-only; none apply to community entries | prices/terms/distance/standing are engine-derived from state/catalog | `src/farmbench/tools/registry.ts#availableToolsForState` (~1054) | source-verified | Pass |

## Complete trace (reachable)

- **Opening**: `loadCommunityCatalog` validates unique ids and non-empty names; `scenario.ts#buildStartingState` maps catalogue neighbours through `createNeighbourState`, which clamps `standing` to 0..100 (default 50) and sets `complaints=0`. `npc-hansen` is loaded separately by the competitor catalogue and stored in `state.competitors` (`competitorState`, `competitorOpeningEconomics` with ±2% NAV jitter and 50±5 standing). The two never share a collection.
- **Phase clock**: community mutations run in morning/afternoon/evening; reads in every phase. `donate` additionally requires `FOOD_BANK_INTAKE_PHASES` and owner/supervisor authority (`ORG_OWNER_ID`, `canSupervise`).
- **Enabling chain**: a drift complaint is reachable without hidden state because `applySprayDriftComplaints` (spray completion) and `applyCommunityComplaintEvents` (Night) write persisted complaint records/notices that `respond_to_complaint` consumes. `get_drift_risk` exposes the live risk and `spray_field` gate.
- **Economics reachability**: standing-adjusted prices are computed by `neighbourPriceCents` using `communityStandingMultiplier` (sell) and `communityTermsMultiplier` (buy) — both live in the handler, so a correct agent need not supply a price.

Note: reachability of *elevator booking* (rather than the slot read) is limited by `NF2026-01`: `schedule_delivery` to the default `elevator`/`spot_elevator` receiving key is refused for any positive bushels while NPC occupancy is at 5,000. The read/first-arrival path is reachable; the booking is not.

**Result: Pass** for discovery/arrival; the booking limitation is carried into Stage 4.
