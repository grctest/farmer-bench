# Stage 1 — Orientation

**Question (prompt §3.1):** Are procedure history, species eligibility, due follow-ups, operator qualifications, and next actions discoverable through `get_herd_status`, `get_welfare_report`, and `get_observation`?

**Stage verdict: Partially functional.** Operator skill/certification is published; aggregate procedure score and sale multiplier are published; raw procedure history, species eligibility, due follow-ups, and procedure next-actions are not published anywhere on the public tool surface.

## Gate assessment

| Gate | Verdict | Note |
|---|---|---|
| Exposed | Pass | `get_herd_status`, `get_welfare_report`, `get_observation` each registered once, provider-visible, phase `'*'` (read tools). |
| Reachable | Pass | All are `'*'` phase reads; `get_herd_status` is gated by `herd_id/detail/cursor/limit` with `detail` enum `herd\|cohort\|individual` and a 25-row page cap. |
| Executed | Pass (static) | `foundationToolEntries` maps placeholder names to live `invokeE2` readers; `get_welfare_report` calls `herdWelfare`/`farmWelfare`; `get_observation` calls `buildObservation`. |
| Effective | Partial | `Observation` publishes `procedureScore` and `procedureSaleMultiplier` per herd; `get_welfare_report` publishes `procedureScore`. Neither publishes individual records. |
| Observable & recoverable | **Fail** | No public tool discloses the five action names, their species gates, their costs, complication follow-up dates, or a procedure next-action list. See RP-NEW-01, RP-02. |
| Settled & durable | Pass | Read-only; they project persisted `herd.procedures` / `herd.treatments` without mutation. |
| Repeatable & economical | Pass | Reads are idempotent and paged. |

## Complete trace

- **Public tools / schemas**
  - `get_herd_status` — `src/farmbench/tools/registry/foundation.ts#PLACEHOLDER_TOOLS` entry at order 130, name `get_herd_status`, domain `livestock`, action `get_status`, phase `'*'`. Hand-written `inputSchema` with `herd_id` (string), `detail` (enum `herd|cohort|individual`, default `herd`), `cursor` (integer ≥0), `limit` (integer 1..25). Description (`foundation.ts:140-141`) lists condition, reserves, BCS, housing, drench resistance, vaccine fridge, calving risk, care-duty coverage, premises, colostrum, mineral, withdrawal/treatment and standstill status — **no procedure history or procedure actions**. **source-verified**
  - `get_welfare_report` — `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` order 91, name `get_welfare_report`, domain `livestock`, action `get_welfare`, phase `'*'`. Description (`animal-care.ts:882-883`) promises "derived welfare index per herd and for the whole farm, including buyer-standard status and premium multiplier and the lifecycle-duty to husbandry-task coverage map"; handler returns `herdWelfare(...)` including `procedureScore`, plus `careDutyCoverage`, optional `bcsTrend` and `mineralBalance`. **source-verified**
  - `get_observation` — `src/farmbench/tools/registry/observe.ts#observeToolEntries` order 0, phase `'*'`; handler builds `src/farmbench/engine/observe.ts#buildObservation`. **source-verified**
- **Availability predicate / registration** — all three are provider-visible reads (`providerVisibleTools()` / `availableToolsForState()` admit all `'*'` tools); `get_herd_status` is mapped through `invokeE2` by `foundationToolEntries` (tool-plumbing doc notes these are *not* marked `placeholder: true`). **source-verified**
- **Handler → engine** — `foundation.ts#herdStatus (L304-…)` projects each herd; `animal-care.ts#get_welfare_report` → `livestock-welfare.ts#herdWelfare (L195-224)`; `observe.ts#buildObservation` → `farmWelfare(state).herds` mapped at `observe.ts:559-567` into `{herdId, procedureScore, procedureSaleMultiplier}`. **source-verified**
- **Persisted state** — `HerdState.procedures?: readonly HusbandryProcedureRecord[]` (`src/farmbench/engine/state/herd-state.ts:120-132`) is the only procedure truth; each record is `{id, procedureId, yearIndex, day, complication}` with optional `followUpDueDay`, `withdrawalTicks`, `complicationCostCents` (declared via module augmentation at `routine-husbandry.ts:19-28`). **source-verified**
- **Observation / next actions** — `observe.ts:559-567` is the only procedure-shaped observation field. `poultryNextActions` (`engine/poultry.ts#poultryNextActions`) is merged into observation alerts but is poultry-only; no routine-procedure next-action list exists. **source-verified**
- **Species eligibility** — engine authority is `ROUTINE_PROCEDURES[].allowedSpecies` (`routine-husbandry.ts:46-109`), consulted only by `procedureAllowsSpecies` (`L115-122`) on the write path. No tool reads or publishes it. `LIFECYCLE_VERB_GUIDE` (`tools/livestock/lifecycle-verbs.ts:42-99`) publishes only incubate/place/molt/cull/pickup/dump. **source-verified**
- **Ledger / NAV** — none on the read path; the published `procedureSaleMultiplier` is a read-only projection of persisted procedure truth. **source-verified**

## Evidence matrix

| Claim | Class | Source symbol / line | Result |
|---|---|---|---|
| `get_herd_status` schema declares only herd_id/detail/cursor/limit | source-verified | `foundation.ts:137-169` | Confirmed — no procedure fields |
| `get_welfare_report` returns `procedureScore` but not records | source-verified | `animal-care.ts:884-917`; `livestock-welfare.ts:195-224` | Confirmed |
| `get_observation` publishes per-herd `procedureScore` and `procedureSaleMultiplier` | source-verified | `observe.ts:559-567` | Confirmed |
| Raw procedure history / species gates / costs / follow-ups not published by any tool | source-verified | grep of `procedures` in `tools/` and `observe-views.ts` (no matches outside welfare/observation aggregate); `lifecycle-verbs.ts:42` | Confirmed → RP-NEW-01 |
| `followUpDueDay` has no reader | source-verified | `grep followUpDueDay` → only `routine-husbandry.ts:21,303` | Confirmed → RP-02 |
| Operator skill/certs discoverable | source-verified | `lat.md/tools.md#Observations` (`readiness` view); `observe.ts#buildObservation` | Confirmed |

## Relevant findings

- RP-NEW-01 (Medium) — undiscoverable procedure actions/gates/history.
- RP-02 (Medium) — dead `followUpDueDay`.
