# Stage 2 — Care status source

**Claim under test:** `careStatus` computes due days and neglect detail, and that detail reaches observation.

**Source-verified.** `src/farmbench/engine/care.ts#careStatus` (lines 274–323) derives `lastFedDays`, `lastWaterDays`, `lastBeddingDays`, `lastVetDays`, `lastInspectionDays` via the `daysSince*` helpers, then builds `reasons` (`feed`, `water`, `bedding`, `vet`, `inspection`, plus `feed_reserve_empty` / `water_reserve_empty` widened at lines 301–310), a `neglected` boolean and a `healthPenaltyPerDay`. It is live: `src/farmbench/engine/observe-views.ts#buildObservationContext` calls it at lines 2620 and 2628 for the herd-care slice; `src/farmbench/tools/registry/animal-care.ts` (line 740) and `#foundation.ts` (line 302) also call it for tool readouts; `src/farmbench/engine/care.ts#herdIsNeglected` delegates to it.

**Critical gap (source-verified):** the `CareStatus` shape (lines 250–259) has **no `dueDay`, no per-task interval boundary and no tool name**. `reasons` are coarse category strings and `lastFedDays` etc. are "days since", not "due on day N". `lat.md/community-welfare.md#Animal care` documents the penalties but never claims a due day is published — so the doc and source agree that readiness is a *staleness* signal, not a chore schedule.

**Runtime-probed.** On the `--seed 1` canonical opening, `readiness.herdCare[0]` was `{herdId:'H-001', due:['feed_reserve_empty','water_reserve_empty'], beddingAgeDays:null, neglected:false, withdrawalTicks:0, housingHeadroom:null}` — no due day, no tool.

**Verdict:** care status is live and correct as a neglect model; it does **not** compute a due day or enabling tool. Finding F1/F2.
