# Stage 8 — Harvest execution and product grading

**Stage verdict: Fully functional.** The harvest handler binds an active work order, derives grade from persisted pond health (not a caller label), mints an integer `fish` lot, and rolls back by rejecting before any mint when prerequisites fail.

## Evidence matrix

| Gate | Status | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | `harvest_fish_pond` registered once, domain `livestock`, phase `M/A/E`, provider-visible | `crop-animal-expansion.ts:427-502`; `registry.ts:380-441` |
| Reachable | Pass | Auto-books `proposed` order with actionable `activate_work_order`; crew gate returns `NO_CREW`/`hire_worker` | `crop-animal-expansion.ts:436-475` |
| Executed | Pass | Active-order checks then state mutation; success sets order `complete` and appends lot | `animal-enterprises.ts:586-676` |
| Effective | Pass | `quantityLb = round(surviving × 1.5 × growthFactor)`; `valueCents = qty × catalog price × FISH_GRADE_MULTIPLIER[grade]` | `:607-619` |
| Observable & recoverable | Pass | `POND_HARVEST_READY` alert; `NOT_READY`, `WORK_ORDER_REQUIRED`, `WORK_ORDER_NOT_ACTIVE`, `NO_SURVIVORS` codes; lot id deduplicated | `:398-399`, `:586-613`, `:620-623` |
| Settled & durable | Pass | Work order `complete`, pond stocked fields removed, lot persisted; invariants run next tick | `:624-676`; `tick.ts:103` |
| Repeatable & economical | Pass (mechanic) | One lot per pond harvest; pond cannot be re-harvested without re-stocking | `:647-674` |

## Full trace

- **Public tool / exact schema.** `harvest_fish_pond` generated schema `["action","pondId"]`+common; handler also reads optional `workOrderId`/`work_order_id` (advertised-schema gap recorded as FP-07, not a grading defect). `input-schema-fallbacks.json`; `crop-animal-expansion.ts:430-500`.
- **Registration / availability predicate.** Single entry order 151; no `available`/`prerequisite`; not placeholder. `registry.ts:498-522`.
- **Handler.** `crop-animal-expansion.ts:436-500` → `animal-enterprises.ts#harvestFishPond:571-677`.
- **Engine mutation.** Requires stocked pond with `stockedYearIndex`/`stockedDay`, active harvest order on the same `fieldId`, `fishPondStatus().harvestReady`; computes `surviving` (`:607`), `growthFactor` (`:608`), `quantityLb` (`:609-612`), rejects `NO_SURVIVORS` (`:613`); `grade = fishGrade(pond.healthPct)` (`:614`), where `fishGrade` uses `FISH_GRADE_HEALTH_THRESHOLDS` ≥85→A, ≥70→B, else C (`:93-96,245-251`); `valueCents` uses `fishProvisionalPrice().centsPerLb` (catalog 180) × `FISH_GRADE_MULTIPLIER` `{A:1.1,B:1,C:0.85}` (`:77-81,615-619`). Lot id from `uniqueNoticeId` (`:620-623`), productId `fish`, unit `lb`, integer `quantity` (`:636-645`). Work order set `complete` (`:624-626`); pond's fingerlings/growth/health/survival/care/water fields stripped, leaving the built pond (`:647-674`).
- **Scheduler / Night caller.** Growth happens at Night via `systems.ts:114-124`; the harvest itself is synchronous in an agent phase. Scheduler's post-harvest treatment of the completed fish work order is a work-order-plumbing defect (FP-07), not a grading defect.
- **Persisted state + invariants.** Lot persisted in `state.inventory`; pond state stripped; `assertStateInvariants` (`tick.ts:103`) checks inventory safe-integer quantities and id uniqueness generically; `assertExpansionState` (`invariants-extra.ts:164-178`) checks pond shape.
- **Observation / alert.** `POND_HARVEST_READY` alert names `harvest_fish_pond` (`observe-alerts.ts:1128-1134`); `get_fish_pond_status` publishes harvest readiness and health (`animal-enterprises.ts:254-272`).
- **Ledger / NAV settlement.** No cash at harvest (`revenueCents:0`, `:630`); the lot's `valueCents` is an accounting basis realized at sale (stage 9). Grade and multiplier are computed **once** here and carried on the lot; no downstream handler recomputes grade from a caller label.
- **Exact source symbols / evidence class.** `source-verified`: `animal-enterprises.ts#harvestFishPond:571-677`, `#fishGrade:245-251`, `#FISH_GRADE_MULTIPLIER:77-81`, `#FISH_GRADE_HEALTH_THRESHOLDS:93-96`, `#fishProvisionalPrice:49-76`; `crop-animal-expansion.ts:427-502`. `committed-artifact`: `lat.md/livestock-systems.md#Routine procedures` and `lat.md/v6-remediation.md#Fish price catalog authority`. `runtime-probed: none`.

## Rollback check

All failure branches (`:577-613`) return `{ok:false, state}` **before** any lot is appended or the work order is closed, so a rejected/incomplete order cannot mint fish (source-verified). A zero-survivor or early pond returns `NO_SURVIVORS`/`NOT_READY` with unmodified state.

## Stage-specific findings

- None at this stage. Cross-reference FP-02 (grade ignored later at sale) and FP-07 (work-order plumbing) in `findings-and-fixes.md`.
