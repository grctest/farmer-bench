# Findings and fixes — winter-colony-survival farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence is `[source-verified]` by direct read, `[runtime-probed]` by read-only probe, and `[committed-artifact]` for declared lenses. A finding stays open only if it still reproduces; closed items are moved to `## Resolved since the prior audit`.

**Verdict:** The profitable overwintering lens, nightly removal loop, starvation debits, requeening and varroa carryover are resolved. Three findings remain (2 medium, 1 low): the calibrated survivor curve is advisory, the day-1 queen checkpoint preempts orientation, and feed quantities are absent from the quality tool.

## Open findings (3)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F37-02 | MEDIUM | `apiaryWinterSurvivors` is advisory, not the removal authority | `[source-verified]` | `engine/calibrated-livestock.ts:327-334`; `engine/bees.ts:1385,1432` |
| F37-03 | MEDIUM | Day-1 queen-failure checkpoint preempts orientation | `[source-verified]` | `engine/bees.ts:956-978` |
| F37-04 | LOW | Feed reserve quantities absent from `get_apiary_quality` | `[source-verified]` | `tools/registry/foundation.ts:609-663` |

### F37-02 — MEDIUM — Calibrated curve advisory only

`apiaryWinterSurvivors` produces the band-midpoint expectation (probe survivors(10)=7) but is referenced only for the expected-survivor number and notice text. Actual removals use per-colony `winterLossFraction` rolls.
**Fix:** make the calibrated expectation authoritative in the removal loop, or document it explicitly as advisory and link observation to the real authority.
**Regression scenarios:** positive — realized survivors match the calibrated band; negative — the published expectation diverges from actual removals.

### F37-03 — MEDIUM — Day-1 queen checkpoint

`queenCheckpointDays = [1,120,240]` with ~6.2% per-checkpoint failure can make a colony queenless on day 1, before the agent can observe or feed.
**Fix:** move the first checkpoint past the first briefing (e.g. day 30) or gate it on an observation/husbandry action.
**Regression scenarios:** positive — no colony is queenless before the first briefing; negative — day-1 failure occurs with no chance to respond.

### F37-04 — LOW — Feed quantities missing from quality

`foundation.ts#apiaryQuality` lacks `syrupReserveKg`, `winterFeedDeficitKg`, `starvationTicks` that `ApiaryObservation` carries.
**Fix:** add them to the quality row.
**Regression scenarios:** positive — the status tool shows a feed shortfall before starvation; negative — the agent cannot see reserves without observation.

## Resolved since the prior audit

| Prior item | Current status | Closing current symbol |
|---|---|---|
| No profitable overwintering season | RESOLVED `[committed-artifact]` | `lotLens('winter-colony-survival-farmer','wintered','lost')` at `lifecycle-drivers-environmental.ts:858` |
| Winter loss cosmetic | RESOLVED `[source-verified]` | day-365 Night removal loop (`bees.ts`) |
| Feed starvation dead | RESOLVED `[source-verified]` | `beeFeedTicksRemaining` → starvation debits (`bees-winter-storage.ts`, `operational-rule-helpers.ts`) |
| Queen failure/requeen dead | RESOLVED `[source-verified]` | `manageBeesRequeue` (`registry-livestock-bees-actions.ts`) with recovery (`bees.ts`) |
| Varroa carryover | RESOLVED `[runtime-probed]` | live at `bees.ts:1119-1123,1391-1397` |

## Evidence chain (no fix needed)

`CALIBRATED_APIARY` band and `winterLossFraction` live (probe: well-fed 0.313 vs neglected 0.775); autumn/spring ration penalty live; feed/queen/mite/starvation alerts live; spring survivors drive honey and contracts. No live provider or full suite was run.
