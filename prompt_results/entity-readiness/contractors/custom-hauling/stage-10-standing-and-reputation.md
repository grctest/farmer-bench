# Stage 10 — Standing and reputation consequences

**Stage verdict: Partially functional.** −3 on cancellation, 0.8/1.0/1.2 capacity mapping, persisted score and observation exposure are live. The required +2 on honouring is applied only for the immediate hire path, not for a booked window settled at Night (CH-03). Evidence labels: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Claim | Gate | Evidence (file:symbol:line) | Class | Result |
| --- | --- | --- | --- | --- |
| +2 honouring applied once | Effective / Settled | Immediate path `machinery.ts:1392–1406` (`adjustReputation(COUNTERPARTY.contractor, 2, 'contractor job honoured')`); Night settlement `coop-system.ts:479–512` has **no** `adjustReputation` call | source-verified | **Fail (CH-03)** |
| −3 cancellation applied | Effective | `machinery.ts:1477–1492`; `reputation.ts#adjustReputation` :119–151 | source-verified | Pass |
| Next booking reads updated score | Effective | `machinery.ts#contractorContext` :121–130 → `getCounterpartyReputation(state,'contractor').score`; used both booking branches :1098, :1199 and quotes :216 | source-verified | Pass |
| 0 / 50 / 100 → 0.8 / 1.0 / 1.2 capacity | Effective | `contractor-capacity.ts#reputationAdjustedContractorCapacityPct` :385–400 (factor :395) | source-verified | Pass |
| Score persisted and surfaced in observation/status | Observable | `reputation.ts#adjustReputation` :134–150; `get_contractor_market` data `contractorScore` `machinery.ts:877`; `observe-views.ts:2360–2369` reputation list; `buildObservation` `allowExternalLabor` `observe.ts:1749` | source-verified | Pass |
| Penalty/standing applied once on repeat calls | Settled | `adjustReputation` bounded/clamped :132–150; cancellation removes booking `:1485–1487` so a second call returns `UNKNOWN_BOOKING` :1443–1449; settlement has notice-id dedupe `coop-system.ts:417–418` | source-verified | Pass |

## Full trace

| Trace element | Source reality |
| --- | --- |
| Public tool/action + exact schema | `hire_contractor` :888–893 (immediate +2), `cancel_contractor_booking` :1431–1436 (−3), `get_contractor_market` :845–850 (score readout) |
| Registration / availability predicate | `machinery.ts:180, 885, 1428`; `registry.ts:380–429, 498–517` |
| Handler | `machinery.ts:1392–1406` (+2), `:1477–1492` (−3); Night path `coop-system.ts:402–515` (no standing change) |
| Engine mutation | `reputation.ts#adjustReputation` :119–151 persists `score`, `violations`, `lastReason`, timestamps |
| Scheduler/Night caller | `labor-system.ts:606–611` settles the booking without standing adjustment |
| Persisted state + invariants | `state.reputation.counterparties.contractor` :134–150; `invariants-community.ts` validates reputation (per `lat.md/invariants.md#...` :23, committed-artifact) |
| Observation / alert | `machinery.ts:877` score; `observe-views.ts:2360–2369`; no standing-change notice from Night settlement |
| Ledger / NAV settlement | Standing changes are state-only, no ledger posting; expense/penalty postings as in stage 9 |
| Evidence class | source-verified (source rows), committed-artifact (invariant index note) |

**Conclusion.** The reputation mechanics are correct but asymmetric: a farmer who honours a pre-booked window receives no +2, while a canceller loses 3. See CH-03.
