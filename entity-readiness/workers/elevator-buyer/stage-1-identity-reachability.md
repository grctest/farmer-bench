# Stage 1 — Identity, role and reachability (elevator buyer)

Scope: reputation key, provider-visible `spot_elevator` channel, `get_elevator_slots`, `counterpartyKind`, and the missing named buyer person ID.

## Evidence matrix

| Item | Evidence (source-verified unless labelled) |
|---|---|
| Public tool / action / schema | `get_reputation` (domain `community`, action `get_reputation`, phase `*`); generated closed schema admits `counterpartyId`/`counterparty_id`/`id` (`input-schema-fallbacks.json#tools.get_reputation`). `get_elevator_slots` (domain `competitors`, action `get_elevator_slots`, phase `*`) admits `day`/`dayIndex` (`foundation.ts:820-826`). |
| Registration / availability | `get_reputation` at `src/farmbench/tools/registry/community.ts:95-135` (order 83). `get_elevator_slots` at `src/farmbench/tools/registry/foundation.ts:155-161` (order 137) with live handler via `foundationToolEntries` (`foundation.ts:870-882`); no `placeholder:true` flag, so `providerVisibleTools()` (`registry.ts:520-522`) includes it. No state predicate; available in all phases. |
| Handler | `community.ts:105-133` resolves a single counterparty with `getCounterpartyReputation` or returns `reputationReport(state)` plus `communityReport(state)`. `foundation.ts:624-643` (`elevatorSlotReport`) filters `state.competitors?.elevatorSlots` by day. |
| Engine mutation | None: both tools are read-only (`get_` prefix). Reputation graph is created at `src/farmbench/engine/scenario.ts:525-528` from `Object.values(COUNTERPARTY)`, so `COUNTERPARTY.elevator = 'elevator'` (`src/farmbench/engine/reputation.ts:18-28`) is pre-seeded and readable. |
| Scheduler / Night caller | `get_elevator_slots` state is refreshed by `src/farmbench/engine/competitor-arena.ts#createCompetitorSystem` (`competitor-arena.ts:134-186`, called in `tick.ts#runTick` order slot `competitors`). |
| Persisted state + invariants | `state.reputation.counterparties.elevator` (bounded 0..100, `reputation.ts:38-40,51-58,268-275`); `state.competitors.elevatorSlots` validated by `invariants-advanced-systems.ts:613-626`. `assertStateInvariants` at `src/farmbench/engine/state/invariants.ts:89`. |
| Observation / alert | `observe-views.ts:895-916` publishes an `elevator` slice with slots, booking totals and `enablingTool:'get_elevator_slots'`; `observe-alerts.ts:1350-1360` alerts fully-booked slots. `observe-views.ts:343-345` publishes the elevator reputation score. |
| Ledger / NAV settlement | None by design: reputation and slots are non-assets (`community-welfare.md:19-23`); no NAV bucket for counterparty identity. |
| Exact source symbols | `reputation.ts#COUNTERPARTY` (18), `#createReputationState` (258), `#getCounterpartyReputation` (84); `community.ts#communityToolEntries` (95); `foundation.ts#elevatorSlotReport` (624), `#invokeE2` (646, 820); `catalog/data/markets/markets.json` `spot_elevator` (5-30); `catalog/data/negotiation/profiles.json#neg-buyer-standard` (20-33); `negotiation.ts#createNegotiationSession` (187, 224); `advanced-systems.ts#openNegotiationTool` (284, 346-348). |
| Evidence class | source-verified; baseline/scope from committed artifacts (`README.md`, `lat.md/*`). No runtime probe. |

## Full trace

`TOOL_REGISTRY` (`tools/registry.ts:380-429`) ← `communityToolEntries` + `foundationToolEntries` → `providerVisibleTools()` (`:520`) / `exportToolSchemas()` (`:586-644`) expose both tools → `availableToolsForState()` (`:498-517`) admits them in every phase with no prerequisite → dispatcher `findTool` (`runner/dispatcher.ts:937`), `availableToolsForSession` gate (`:1106-1135`), `validateToolArgs` (`:1169`; `tool-validation.ts:39-71`, generated tools use the broad domain validation schema), `normalizeToolArgKeys` (`:1387`; `registry-types.ts:276-290`) → handler (`:1385`) → read-only `FarmState` projection → no engine mutation → no scheduler/Night effect on reputation (the competitor system refreshes slots on `runTick`) → `buildObservation` (`observe.ts:1669`) / `observe-views.ts` → no ledger/NAV posting → `assertStateInvariants` (`invariants.ts:89`) validates bounded reputation and slot arrays.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | One registration each; provider-visible; correct domains; schema admits `counterpartyId` and `day`. |
| Reachable | **Fail (partial)** | Abstract `elevator` key is reachable, but **no named buyer person ID exists** in `COUNTERPARTY`, the market catalog or any other catalog; `open_negotiation` defaults a buyer session's `counterpartyId` to `'buyer'`, not `'elevator'` (`advanced-systems.ts:347`), so the buyer-negotiation identity is disconnected from elevator reputation. `counterpartyKind:'buyer'` is correct (`profiles.json:22`, `negotiation.ts:224`). |
| Executed | Pass | Handlers are live and read real state. |
| Effective | Pass (read effect) | The reputation graph and slot report change with state. |
| Observable + recoverable | Pass | `get_reputation`, `get_elevator_slots`, observation slice and alerts disclose state. |
| Settled + durable | Pass (non-asset) | Reputation/slots persist in state across ticks; no cash posting expected. |
| Repeatable + economical | Pass | Read-only calls are idempotent-safe via dispatcher content-addressed cache (`dispatcher.ts:774-792`). |

Stage verdict: **Partially functional** — find `EB-03` (High) in `findings-and-fixes.md`.
