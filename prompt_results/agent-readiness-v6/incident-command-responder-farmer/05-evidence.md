# Stage 5 — Evidence

**Stage verdict: Fully functional as an advisory signal, and honestly disclosed as such.** `scoreEventResponse` has a live caller and its output is never used as a settlement or NAV authority. The real economic consequence of a response is the ledger posting (`repairs`/`cash`) and the avoided/charged `losses` posting; the response *grade* is explicitly labelled advisory.

Gate table:

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `respond_to_incident` returns `responseScore`/`responseBasis`; status view returns `containmentPct` |
| Reachable | Pass | Computed on every response that resolves a linked event severity |
| Executed | Pass | `scoreEventResponse` returns a bounded [0,1] number from severity/stage/response |
| Effective | Pass **as advisory** | No ledger/state mutation from the score; disclosed via `responseBasis:'ADVISORY_ONLY'`/`'event'` and `response.advisory:true`, `gradePublished:false` |
| Observable and recoverable | Pass | Score, basis and per-incident action-derived `responseScore` are returned to the caller |
| Settled and durable | Pass (no settlement claimed) | View-only; nothing to double-post |
| Repeatable and economical | Pass | Grade is not promoted into NAV; costs/losses settle through their own once-keys |

## Complete trace

| Element | Current-source detail | Symbol / location | Evidence |
|---|---|---|---|
| Public tool + exact schema | `respond_to_incident` result data spreads engine fields plus `responseScore?:number` and `responseBasis` of `ADVISORY_ONLY` or `event`; `get_incident_status` returns `containmentPct`; disaster-recovery view returns `responseScore` per incident and `containmentRatePct`. | `registry/emergency-response.ts` (101–110, 124–133); `disaster-recovery-view.ts` (244–279) | source-verified |
| Registration / availability | Same entries as stages 1–4; no separate evidence tool. | `registry/emergency-response.ts#emergencyResponseToolEntries` | source-verified |
| Handler | After `respondToIncident` succeeds, the handler finds the linked event, derives `severity` (`linked?.severity ?? result.data.severity`), `stage` (`eventStage(linked, ticks) ?? 'active'`), and calls `scoreEventResponse(..., contained ? 'mitigated' : 'monitored')`. With no severity it omits the score and sets `responseBasis:'ADVISORY_ONLY'`. | `registry/emergency-response.ts` (83–110) | source-verified |
| Engine mutation | **None from the score.** `scoreEventResponse` is a pure function of `severity`, `stage`, `response`. | `engine/events.ts#scoreEventResponse` (1382–1395) | source-verified |
| Scheduler / Night caller | No Night caller for the score; Night posts losses via `advanceIncidentsNight` only. | `engine/labor-system.ts#runNightDomainPasses` 531 | source-verified |
| Persisted state + invariants | Grade is not persisted into incident state; `IncidentState` has no score field. Views recompute `responseScore` from `taken.size / total` at read time. | `emergency-response.ts#IncidentState` (308–325); `disaster-recovery-view.ts` 255–257 | source-verified |
| Observation / alert | `responseBasis` tells the caller whether a grade is event-linked or advisory-only; the disaster-recovery view publishes `advisory:true, gradePublished:false`. | `registry/emergency-response.ts` 106–108; `disaster-recovery-view.ts` 273–279 | source-verified |
| Ledger / NAV settlement | `scoring.ts#computeNav` (1032) reads cash at line 839. No grep hit for `incidents`, `containment`, `responseScore`, or `scoreEventResponse` anywhere in `scoring.ts`. Costs/losses reach cash through their own once-keyed postings. | `engine/scoring.ts` (839, 1032); `emergency-response.ts` (503–543, 691–708) | source-verified |

## Score semantics (source-verified)

`scoreEventResponse(staged, response)`:

- base = 1 (high), 0.6 (medium), 0.3 (low);
- `resolved` or `watch` stage returns base unchanged;
- otherwise `mitigated` → base, `monitored` → base×0.6, `none` → base×0.4 (warning) or base×0.2, `ignored` → 0.

This is a ranking signal only. `eventStage` (events-breadth.ts) and `activeHazardCount` (events.ts 1397–1426) feed the hazard/compound view, not settlement.

## Evidence matrix

| Material claim | Class | Source |
|---|---|---|
| `scoreEventResponse` has a live caller (resolved-since-prior-audit item) | source-verified | `registry/emergency-response.ts` 92; `events.ts#scoreEventResponse` 1382 |
| Advisory-only basis is disclosed when no severity resolves | source-verified | `registry/emergency-response.ts` 106–108 |
| View layer declares `advisory:true, gradePublished:false` | source-verified | `disaster-recovery-view.ts` 273–276 |
| Grade is absent from NAV/scoring | source-verified | `scoring.ts` (no match for incidents/containment/responseScore), cash at 839, `#computeNav` 1032 |
| Real response consequence is ledger cash (costs and losses) | source-verified | `respondToIncident` 503–543; `advanceIncidentsNight` 691–733 |
| A response grade changes score at runtime | **not re-probed** | no dispatcher probe authorized; and source shows no settlement path |
| Prior audit said the grade was an undisclosed no-op | historical | prompt resolved-item note; re-confirmed disclosed advisory |

## Findings touching this stage

None. The advisory disclosure is correct and no finding is raised. Any future promotion of `responseScore` into NAV would need a state-derived authority and a once-key; it is deliberately not done today.
