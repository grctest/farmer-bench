# Stage 4 - Noisy fidelity

Confirm noise perturbs values only, not state, ids or counts.

## Evidence matrix

| Check | Result | Source | Evidence class |
| --- | --- | --- | --- |
| Field values scaled only | Pass | `transformFields` (`observability.ts:98-117`) |
| Herd values scaled only | Pass | `transformHerds` (`:120-150`) |
| Ids preserved | Pass | spreads `...field`, `...herd` |
| Counts unchanged in main observation | Pass | no count fields rewritten in noisy branch (`:196-211`) |
| Ambiguous alert may be added | Documented | `ambiguousAlerts` (`:163-178`), docs `providers.md:43` |
| Scalar noise in read projection | Opt-in | `noisyScalars` option (`:362`), not set by dispatcher (`dispatcher-transcript.ts:72-80`) |

## Trace

- Noisy is a pure value perturbation: soil water ±8%, GDD ±3%, herd health ±3 points, feed ±5%, each rounded, keyed by seed/date/phase/tick/id.
- Ids, array lengths and the main count fields are untouched, so the agent cannot mistake a noisy record for a different one.
- The ambiguous alert is an intentional, documented view addition ("may add an ambiguous alert"), not a state change; it is a high-visibility reminder to re-check.
- In the generalized read projection noise is applied to known numeric leaves; `noisyScalars` is not enabled by the dispatcher, so arbitrary scalars are not perturbed there - a narrower behaviour than the main observation, but not a correctness defect.
