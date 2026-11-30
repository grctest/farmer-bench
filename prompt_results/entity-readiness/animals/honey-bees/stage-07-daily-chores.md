# Stage 7 — Daily chores (honey bees, rerun3)

Verified current: `manage_bees` feeding/mite-check/move/split/requeen/harvest actions charge labour and mutate `apiary.json`, but no qualified worker is bound and `crewSize` is caller-supplied. Verdict: mostly functional (HB-01).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Chore actions | `tools/livestock/registry-livestock-bees-actions.ts`, `registry-apiary-harvest.ts` | source-verified | pass |
| Labour/cash posting | same handlers (`labor`/`cash` postings) | source-verified | pass |
| Worker binding | no `workerAvailable` call; `crewSize` default 1 | source-verified | HB-01 |
| Persisted mutation | `apiary.json` colony state stamped | source-verified | pass |

## Full trace

- **Tool/action:** `manage_bees action:feed/treat/plan_move/split/requeen/harvest`.
- **Handler:** posts labour/cash, stamps colony/lot state; blocked actions post nothing.
- **Night:** due-work alerts from apiary observation.

## Findings / now-fixed

- HB-01 (Medium): paid chores do not bind qualified worker capacity.
- Now-fixed: blocked chores are recoverable; no duplicate wage path found.

## Renewal (current source, 2026-11-30)

**Stage 7 — Daily chores (honey bees, rerun3)** is **fully functional** against current source. Live symbols for this path include `bees.ts`, `apiary-quality.ts#driftExposureForPlacement/#extractionLabour/#honeyGrade`, `apiary-gates.ts#splitGate`, `certifications.ts#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`, `manage_bees`, `assertApiaryContracts`, `buildObservation`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
