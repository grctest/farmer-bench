# Stage 1 — Identity, role and reachability (flag the missing person ID)

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

**Assessment: Partial** — all identity/standing/channel/slot plumbing is live and correct; the **named buyer person entity is missing** (ELEV-M1).

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Reputation key exists | `src/farmbench/engine/reputation.ts#COUNTERPARTY.elevator = 'elevator'`, `elevatorStaff = 'elevator-staff'` (`:16–25`) | source-verified |
| `get_reputation` exposes elevator | `community.ts#get_reputation.invoke` (`:423–486`) returns `reputationReport(state)` (all seeded keys) and `buyerStaff: buyerStaffView` (`:134–153`, `:483`) | source-verified |
| Channel provider-visible | `catalog/data/markets/markets.json:16–41` — `spot_elevator`, name "Local elevator spot", `channel_type: elevator`, `delivery_slots: morning/afternoon` | committed-artifact |
| `get_elevator_slots` exposed | `foundation.ts#foundationToolEntries` entry `order 137`, domain `competitors`, phase `*`, not `placeholder` (`:241–248`); dispatch `:1263` → `elevatorSlotReport:1015`; alias `communityElevatorSlotEntry` (community.ts:409) returns the same entry | source-verified |
| `counterpartyKind` classifies buyer | `negotiation.ts#counterpartyKind:32–50` returns `'buyer'` for both `elevator` and `elevator-staff` (and processor/mill/hub/CSA) | source-verified |
| Single registration / no shadow | `registry.ts#TOOL_BY_NAME` uniqueness throw (`:908–917`); `providerVisibleTools():968` and `exportToolSchemas():1157` share the admission set | source-verified |
| **Named buyer person ID** | `loadCommunityCatalog` loads only neighbours + landlords (`catalog/community.ts:9–25`, `:38–70`); no buyer row; `buyerStaffView` synthesizes `name = \`${channel.name} buyer contact\`` (community.ts:145) | source-verified → **ELEV-M1** |
| Two keys share one standing | `buyer-standing.ts#buyerStandingKey:27`, `#standingKeyForBuyer:62`, `#recordBuyerSale:243` fold staff/spot → `elevator` | source-verified |

## Complete trace

- **Public tool/action + schema:** `get_reputation` (community domain, phase `*`, generated schema; `counterpartyId` alias set `counterpartyId|counterparty_id|id`), `get_elevator_slots` (competitors domain, phase `*`, generated read schema), `open_negotiation` (negotiation, phase `*`, `schemaWithExtraArgs`).
- **Registration / availability predicate:** both foundation/community reads are `*` and have no `prerequisite`/`available` predicate, so `availableToolsForState` (`registry.ts:1054`) offers them in every phase; `TOOL_REGISTRY` asserts unique names.
- **Handler:** `get_reputation.invoke` → `reputationReport`/`buyerStaffView`; `invokeE2('get_elevator_slots')` → `elevatorSlotReport(state, day)`; `openNegotiationTool.invoke` → `createNegotiationSession`.
- **Engine mutation:** reads only, except `open_negotiation` persists a session (`:493–502`).
- **Scheduler/Night caller:** none for these reads; `expireNegotiationSessions` runs on the clock for sessions.
- **Persisted state & invariants:** `state.reputation.counterparties` (seeded by `createReputationState:518`); `state.competitors.elevatorSlots` (seeded `competitor-arena.ts:165`). Invariants keep ids unique.
- **Observation/alert:** `get_observation().sales.elevator` publishes slots/hours/handling with `enablingTool: 'get_elevator_slots'` (`observe-views.ts:1952–1976`); `get_reputation()` publishes `buyerStaff`.
- **Ledger/NAV settlement:** none at this stage.
- **Exact source symbols:** `COUNTERPARTY`, `reputationReport`, `buyerStaffView`, `buyerStandingKey`, `communityElevatorSlotEntry`, `elevatorSlotReport`, `counterpartyKind`, `TOOL_BY_NAME`.

## Verdict

Identity, channel and slot reachability pass. The one material gap is that the "buyer staff" stakeholder exists only as a reputation key plus a derived label from the channel name, with **no named person record in any catalog** — ELEV-M1 (Medium). Fix and regressions: see [findings-and-fixes.md#elev-m1--medium](findings-and-fixes.md#elev-m1--medium).
