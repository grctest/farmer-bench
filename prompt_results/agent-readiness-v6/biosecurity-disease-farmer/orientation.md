# Stage 1 — Orientation (get_herd_status / get_livestock_movements / manage_livestock inspect / standstill_status)

**Stage verdict:** **Fully functional** (technical). All orientation reads are registered, provider-visible, phase `'*'` or `M/A/E`, and return persisted truth. No finding is raised at this stage; the enabling-tool quality of disease notices is tracked in BF-BIO-05.

Evidence basis: source-verified; runtime not re-probed. Seed 1 / `realism_v1` / `individual` detail / opening herd `H-001` (60 layers) / 365-day horizon as recorded in `README.md`.

## Evidence matrix

| Gate | Public tool / action | Exact schema / args | Registration + availability | Evidence class | Result |
|---|---|---|---|---|---|
| Exposed | `get_herd_status` | Hand-written closed schema: `herd_id`, `detail` enum `herd|cohort|individual` default `herd`, `cursor` ≥0 default 0, `limit` 1..25 default 25; `additionalProperties:false` implied by declared schema | `src/farmbench/tools/registry/foundation.ts#PLACEHOLDER_TOOLS` order 130; phase `'*'`; `invokeE2` maps to live reader; re-export at `foundation.ts` lines 1062-1106 | source-verified | Pass — one registry entry, provider-visible, declared schema admits all handler args |
| Exposed | `get_livestock_movements` | Generated read schema: `herd_id`→`herdId` alias, `cursor`, `limit` (handler defaults 50) | `foundation.ts` order 131; phase `'*'`; handler lines 1108-1140 | source-verified | Pass |
| Exposed | `manage_livestock action=inspect` | Generated mutation schema, `action` free string (`input-schema-fallbacks.ts#toolArgSchema` line 1846); `herdId`, `cohortId`, `animalIds`, `tag` | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` order 81, `M/A/E`, `available: state.livestock.length>0`, prerequisite `livestock` | source-verified | Pass |
| Exposed | `manage_livestock action=standstill_status` / `standstill` | Same `manage_livestock` schema; aliases in `FOLLOWUP_ACTION_HANDLERS` lines 1603-1604 | `livestock.ts` order 81 | source-verified | Pass |
| Reachable | All four | Livestock domain active at open (`H-001`); no cash/inventory/certification gate on reads | `registry.ts#availableToolsForState` line 1054 | source-verified | Pass |
| Executed | Dispatcher | `normalizeToolArgKeys` → `validateToolArgs` → `invokeToolCore` → handler | `src/farmbench/runner/dispatcher.ts` lines 1361-1362, 1084; `tool-validation.ts#validateToolArgs` line 252 | source-verified | Pass (static) |
| Effective | Reads | Return persisted `HerdState`, `movementPage`, `standstillStatus` | see trace below | source-verified | Pass |
| Observable | Alerts | `biosecurity:standstill` alert names `get_livestock_movements`; withdrawal alert names `get_herd_status` | `observe-alerts.ts` lines 3172-3175, 3226-3236 | source-verified | Pass |
| Settled/durable | n/a | Read-only tools do not mutate state or ledger | handler bodies | source-verified | Pass |
| Repeatable | n/a | Idempotent reads | handler bodies | source-verified | Pass |

## Complete trace

- **Public tool/action and exact schema:** as in matrix. `manage_livestock` description (`livestock.ts` line 97) advertises `inspect`, `standstill_status`, `movement`, `report_disease`, `depopulate`; the handler alias table also accepts `standstill` (`registry-livestock-followups.ts` line 1603).
- **Registration and availability predicate:** `manage_livestock` is `M/A/E`, `available: state.livestock.length > 0`, `prerequisite: 'livestock'` (`livestock.ts` 98-100). The two `get_*` tools are `phase '*'`, no availability predicate (`foundation.ts` 140, 176).
- **Handler:** `manageLivestock` (`registry-livestock.ts` line 251) short-circuits `inspect` before herd lookup (lines 262-299) and hands `standstill`/`standstill_status` to `manageLivestockFollowups` (line 404) → `standstillFollowup` (line 537). `get_herd_status` is `herdStatus` (`foundation.ts` line 304); `get_livestock_movements` is inlined at `foundation.ts` 1108-1140.
- **Engine mutation:** none — all four are read-only. `manageLivestock`'s `inspect` path calls `parseAnimalScope` for optional scoping but returns `{state}` unchanged.
- **Scheduler/Night caller:** none (reads). Night writers that populate the state these reads expose: `advanceHerdForTick` (`livestock-tick.ts` 1140), `advancePredationNight` (`labor-system.ts` 539), `deriveClinicalSick` writer (`livestock-tick.ts` 1742).
- **Persisted state and invariants:** `herd.disease`, `herd.movements`, `herd.purchaseOnFile`, `herd.treatments`, `herd.clinicalSick`, `herd.individuals`/`herd.cohorts`; validated by `assertStateInvariants` (`invariants.ts` 127) which calls `assertLivestock`, `assertPredationState`, `assertFoodSafetyState`, `assertUniqueIds`.
- **Observation/alert:** `get_herd_status` publishes `standstill: standstillStatus(herd)` (pathogen, daysRemaining, reportable, movementBlocked, controlZoneMiles, standstillRadiusMiles), `withdrawal` with `ticksRemaining`/`blockingTreatmentId`/`treatments`, `certifications`, `movements` count (`foundation.ts` 463-488). `get_livestock_movements` returns `premisesId`, `standstill`, `certificates`, paged `movements`, `nextCursor`, `total` (`foundation.ts` 1117-1136). `herdDecisionProjection.standstill` reports arrival days + quarantine flag (`observe-alerts.ts` 4314-4317).
- **Ledger/NAV settlement:** read-only; no postings. NAV consumes `herd.valueCents` via `computeNav` (`scoring.ts` 797-800, 1032).
- **Exact source symbols:** `livestock.ts#livestockToolEntries`; `registry-livestock.ts#manageLivestock`; `registry-livestock-followups.ts#standstillFollowup`, `#FOLLOWUP_ACTION_HANDLERS`; `foundation.ts#herdStatus`, `#PLACEHOLDER_TOOLS`; `livestock-movements.ts#movementPage`, `#movementReport`; `livestock-reportable.ts#standstillStatus`; `observe-alerts.ts#herdDecisionProjection`.
- **Evidence class:** source-verified throughout; runtime not re-probed.

## Consistency check required by the prompt

- **Disease / quarantine:** `standstillStatus(herd)` reads `herd.disease.quarantined` and `daysRemaining` (`livestock-reportable.ts` 281-305); `herdQuarantined` reads the same flag (`livestock-disease.ts` 183-185). Consistent.
- **Arrival standstill:** `herdDecisionProjection.standstill.daysRemaining` uses `arrivalStandstill(herd.movements, ordinal)` (`observe-alerts.ts` 4166-4169); the authoritative sale gate uses the same helper plus `purchaseOnFile` (`livestock-sale-gate.ts` 516-520). Consistent.
- **Certificate:** `get_herd_status` lists certificate ids from movement rows; `certificateForHerd` (`livestock-movements.ts` 439-478) derives the actually-accepted newest certificate from the same rows plus `purchaseOnFile`. Consistent.
- **Treatment / withdrawal:** `get_herd_status.withdrawal` uses `checkLivestockSaleAllowed` (`foundation.ts` 415-419, 478-487); `herdDecisionProjection.withdrawal` uses `herdWithdrawalTicks`; the gate uses `saleGateForHerd` (`livestock-sale-gate.ts` 648-653). All resolve `max(startedTick + withdrawalTicks - currentTick, 0)`. Consistent.
- **Next containment action:** withdrawal and arrival-standstill alerts name read tools; disease-notice enabling tools are missing (tracked as BF-BIO-05), but `get_herd_status` + `standstill_status` provide the next action (`manage_livestock action:standstill_status` is the gate's `enablingTool` for STANDSTILL/CONTROL_ZONE/QUARANTINE blocks, `livestock-sale-gate.ts` 124-137).
