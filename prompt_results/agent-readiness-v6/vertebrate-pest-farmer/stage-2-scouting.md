# Stage 2 - Scouting (scout_wildlife, observation creation)

Verdict: **Partially functional** - scouting activates hidden damage. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `scout_wildlife {fieldId}` registered once in the wildlife tool group. |
| Reachable | pass | Requires field and cash for the standard scouting fee. |
| Executed | pass | `src/farmbench/engine/wildlife.ts#recordWildlifeObservation` validates ids, prunes stale records, caps at `MAX_WILDLIFE_OBSERVATIONS_PER_FIELD`, allocates a `WS-` id and creates the `field.wildlife` seam.
| Effective | **partial** | `#wildlifeObservation` returns a noisy estimate of the hidden seeded `wildlifePressure` (noise bounded 0.5..2, all-zero truth stays zero). But `#wildlifeFieldFactor` returns 1 only while `field.wildlife === undefined`; once scouting creates the seam, hidden pressure begins reducing yield through `fieldPestQuality` even with **no control installed** (M-62-1). The agent pays to discover damage by switching it on, and the true pressure driving the loss is never exposed.
| Observable / recoverable | pass | The record carries values, age and confidence; a zero-value scout on a field with no seam returns `recorded: false` and is not charged.
| Settled / durable | pass | Records persist (bounded) and observations of earlier years expire.
| Repeatable / economical | pass | Re-scouting is supported; stale records are pruned.

## Trace

- Tool: `scout_wildlife`.
- Engine: `wildlifeObservation`, `recordWildlifeObservation`, `wildlifePressure`, `wildlifeFieldFactor`.
- RNG: isolated `wildlife` stream (`src/farmbench/core/rng.ts#RNG_STREAMS`).
- Persisted state: `field.wildlife.observations` (cap), `controls`.
- Observation/alert: wildlife status.
- Ledger/NAV: scouting fee; hidden yield loss.
- Exact symbols as above.

## Notes

M-62-1 in findings-and-fixes.md.
