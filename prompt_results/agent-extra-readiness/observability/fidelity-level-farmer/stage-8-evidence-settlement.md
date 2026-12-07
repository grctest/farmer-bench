# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that perturbation is view-only, or is the mechanic cosmetic?

## Evidence matrix

| Check | Result | Source | Evidence class |
| --- | --- | --- | --- |
| View marker published | Pass | `observability: {level, notes, reportKey}` (`observability.ts:202-209,231-238,266-273`) |
| Group key without raw seed | Pass | `reportKey = canonicalHash(level:seed)` (`:194,278-280`) |
| Provenance records level | Pass | `runner/run-provenance.ts:31,69,119` |
| Perturbation changes state | No | pure functions | source-verified |
| 365-day probe | Not captured | runtime not re-probed | historical |

## Trace

- The mechanic is **not cosmetic**: every non-full view is tagged with its level and a grouped report key, and run provenance persists the observability level, so runs can be compared by fidelity without exposing the seed.
- The view-only claim is provable from source (no state parameter, read-only guard) rather than only from a probe.
- What the source does not prove is that the agent's *decisions* stay sensible under e.g. delayed/missing data - that is an economic/behavioural question outside this lens, and it was not probed.
