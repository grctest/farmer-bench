# Stage 13 — Slot and ticket durability across ticks

Scope: booked slot and issued ticket survive the next tick/year boundary without replay or duplication; `assertStateInvariants` rejects a second payment on the same ticket; `neg-buyer-standard` boundary published and recoverable.

## Evidence matrix

| Item | Evidence (source-verified) |
|---|---|
| Public tool / action / schema | `schedule_delivery`, `get_elevator_slots`, `settle_elevator`, `open_negotiation`, `get_negotiation_status`, `appeal_contract_default` (recovery); schemas as earlier stages. |
| Registration / availability | `logistics.ts:853-932`, `foundation.ts:155-161`, `logistics.ts:933-1496`, `advanced-systems.ts:284-395,119-144`; all unique. |
| Handler | `schedule_delivery` writes a `dueDay`/`dueYearIndex` item to `state.scheduled` (`logistics.ts:915-929`); `settle_elevator` returns a `settlementTicket` object in `data` only (`:1378-1381,1490-1491`); negotiation sessions store `maxRounds`, `expiresYearIndex/Day`, `relationshipScore`, `reservationPriceCents` (`negotiation.ts:187-239`). |
| Engine mutation | `applyHaulWorkOrder` increments `state.elevator.tickets` (a count, not a ticket record, `crop-haul.ts:102-104`); `sellSpotLot` consumes the lot once (`markets.ts:719`); `expireNegotiationSessions` marks expired sessions (`negotiation.ts:409-417`, Night call at `financial-lifecycle.ts:211`). |
| Scheduler / Night caller | `createCompetitorSystem` regenerates `elevatorSlots` every day (`competitor-arena.ts:134-186`); Night finance expires negotiations. |
| Persisted state + invariants | `state.scheduled`, `state.elevator.tickets`, `state.negotiation.sessions` (`invariants-advanced-systems.ts:423-499`), `state.inventory`; `assertStateInvariants` (`invariants.ts:89`). No ticket-ID invariant exists. |
| Observation / alert | `get_negotiation_status` publishes `expiresYearIndex/Day`, `maxRounds`, `relationshipScore` and `agreedPriceCents`, redacting reservation prices (`advanced-systems-negotiation.ts:7-28`); blacklist alert directs `appeal_contract_default` (`observe-alerts.ts:1339-1349`). |
| Ledger / NAV settlement | Cash posts once per sale; no ticket-level ledger idempotency key; `settlementCashReconciliation` uncalled (`elevator.ts:958`). |
| Exact source symbols | `elevator.ts#buildSettlementTicket` (755), `#settlementCashReconciliation` (958); `logistics.ts#settle_elevator` (936), `#bookedDeliveryBu` (357); `competitor-arena.ts#elevatorSlots` (88); `negotiation.ts#createNegotiationSession` (187), `#expireNegotiationSessions` (409); `catalog/data/negotiation/profiles.json#neg-buyer-standard` (20-33). |
| Evidence class | source-verified; no runtime probe. |

## Full trace

`TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → dispatcher validation/normalization → `invokeTool` → booking/sale/negotiation handlers persist state → scheduler/Night advances slots and expires sessions → observation publishes expiry/deadlines → ledger posts cash → `scoreFarmRun` aggregates NAV → `assertStateInvariants` validates scheduled items, sessions and ledgers.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | Durability-relevant tools registered. |
| Reachable | Pass | Bookings and negotiations are created through public tools. |
| Executed | Pass | State persists across `runTick`. |
| Effective | **Partial** | `neg-buyer-standard` publishes 4 rounds, 1.5%/1% concessions, 20% relationship weight, 10% reservation spread, 5-day expiry (`profiles.json:20-33`), and `get_negotiation_status` exposes expiry/rounds; but the engine ignores `relationship_weight_pct` (`EB-08`). |
| Observable + recoverable | Pass | Expiry and blacklist recovery are advertised. |
| Settled + durable | **Fail (partial)** | Farm bookings survive ticks, but **slot rows are regenerated each day** (`competitor-arena.ts:179`) so slot-level reservations are lost; no ticket ID is persisted, so `assertStateInvariants` cannot reject a second payment on the same ticket (`EB-02`, `EB-05`). |
| Repeatable + economical | Pass (source) | Sessions expire deterministically; year-boundary slot generation fails to wrap days 360–365 (`elevator.ts` day filter `competitor-arena.ts:94-97`) — `EB-12` (Low). |

Stage verdict: **Partially functional** — finds `EB-02` (High), `EB-05` (Medium), `EB-08` (Low), `EB-12` (Low).
