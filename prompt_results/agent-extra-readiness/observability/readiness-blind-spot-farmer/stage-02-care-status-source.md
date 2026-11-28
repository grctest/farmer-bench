# Stage 2 — Care status source

**Lens audit stage** of the readiness-blind-spot-farmer operational loop. Verdict: PARTIAL — care state live, due day absent..

## What works
- `src/farmbench/engine/care.ts#careStatus` (274–323) derives `lastFedDays`/`lastWaterDays`/`lastBeddingDays`/`lastVetDays`/`lastInspectionDays` plus `reasons` such as `feed_reserve_empty`.
- Live callers: `observe-views.ts#buildObservationContext` (2669/2677), `tools/registry/animal-care.ts` (740), `tools/registry/foundation.ts` (339), `livestock-tick.ts` (520), `livestock-welfare.ts` (142/161).
- `lat.md/community-welfare.md#Animal care` documents the feed/water/bedding penalty bands and the no-ledger rule; the code matches.

## What is broken / missing for an AI agent
- `careStatus` computes "days since" values, never a due-on day or a next-due day; nothing derives `dueDay` from `CARE_TASK_SPECS` intervals.
- Reserve-gap reasons (`feed_reserve_empty`, `water_reserve_empty`) are widened with no date or tool, so they are detect-only.

## How to fix
- Add `dueDay`/`nextDueDay` to `CareStatus` derived from the last-done date plus `CARE_TASK_SPECS[task].intervalDays`, keeping `neglected` penalties unchanged so golden hashes are unaffected.

## Evidence
- source-verified: `engine/care.ts#careStatus` with five live call chains above.
- runtime-probed: opening `herdCare` for H-001 = `{due:["feed_reserve_empty","water_reserve_empty"], neglected:false, beddingAgeDays:null}` — no day.

## Stage verdict
PARTIAL — care state live, due day absent.
