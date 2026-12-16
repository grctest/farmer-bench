# Stage 3 - Economic threshold floor

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `src/farmbench/engine/wildlife.ts#economicThresholdForSpecies` | source-verified | pass |
| Reachable | Delegates to `src/farmbench/engine/pests.ts#economicThresholdPressure` | source-verified | pass |
| Executed | Threshold = cost / (crop value x max loss x efficacy) | source-verified | pass |
| Effective | `wildlifeTreatmentDecision` reports acre-scaled totals and `treat` only when pressure >= threshold and net benefit > 0 | source-verified | pass |
| Observable | Threshold published beside pressure | source-verified | pass |
| Settled | A below-threshold sighting cannot silently command a purchase | source-verified (decision shape) | pass |

**Verdict.** Pass. WLD-*-03/04 are resolved.
