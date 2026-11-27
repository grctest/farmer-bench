# Stage 3: Weigh sessions

## Verdict

**Partially functional.** Weigh uses a seeded offset on a baseline, with no caller weight accepted; DEFAULT_CULL_WEIGHT_KG is species-specific and flows to valuation.

## Public surface and trace

- **Public tool / action:** manage_herd_work action=weigh with sessionId/session_id
- **Exact schema / aliases:** sessionId/session_id; no weight argument accepted.
- **Registration & availability predicate:** herdWorkToolEntries; operator gate.
- **Handler:** weigh case (registry/herd-work.ts:153-163) -> runWeighSession.
- **Engine mutation:** runWeighSession (herd-work.ts:212) computes avgWeightKg from baseline * (0.97+noise*0.06) and seeds BCS history; marks complete.
- **Scheduler / Night caller:** No separate Night dependency.
- **Persisted state & invariants:** herd.avgWeightKg, conditionScoreHistory; session complete flag.
- **Observation / alert:** get_herd_status / quotes expose default weight and trend.
- **Ledger / NAV settlement:** Weight feeds auction/processor valuation (animal-care.ts:1186, registry-livestock-depth.ts:136).

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | One entry (source-verified). |
| Reachable | Session must exist and be weigh kind (source-verified). |
| Executed | Handler live (source-verified). |
| Effective | Weight and BCS update (source-verified). |
| Observable | Status/quotes expose weight (source-verified). |
| Settled | No cash; valuation downstream (source-verified). |
| Repeatable | ALREADY_CONTAINED on repeat (source-verified). |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| Seeded noise bound 0.97..1.03, no caller weight | source-verified | herd-work.ts:226-239 |
| Species-specific DEFAULT_CULL_WEIGHT_KG fallback 80 kg default | source-verified | livestock-breeding.ts:108; herd-work.ts:236 |
| One-time completion via complete flag | source-verified | herd-work.ts:223, :254 |

## Notes

No additional stage-specific notes.
