# Stage 4 - Stale alert timing

Confirm `imageryAlerts` fires only after expiry, not before or only at expiry.

## Evidence matrix

| Check | Result | Source | Evidence class |
| --- | --- | --- | --- |
| Alert predicate | Fires at `days <= 2` and after expiry | `engine/imagery.ts:364-369` (`days < 0 \|\| days <= IMAGERY_EXPIRY_WARNING_DAYS`) | source-verified |
| Warning band constant | 2 days | `IMAGERY_EXPIRY_WARNING_DAYS` (`imagery.ts:84`) | source-verified |
| Before-expiry alert | Present | `imagery.ts:374-375` ("expires in N day(s)") | source-verified |
| After-expiry alert | Present | `imagery.ts:373-374` ("is stale") | source-verified |
| Reaches observation | Pass | `observe-views.ts:3406` -> `allAlerts` | source-verified |
| Reaches status tool | Pass | `registry/imagery.ts:97` (`stale` count) | source-verified |
| Severity ordering | Inverted | stale = `low`, expiring = `medium` (`imagery.ts:376`) | source-verified |

## Trace

- The suspected "fires only after expiry" seam is **not** present. The filter fires in the two days before expiry and every day after, so an agent can refresh in time.
- The expression `days < 0 || days <= 2` is redundant: `days <= 2` already covers negatives. Harmless, but it hides the intended two-sided rule from a reader.
- Defect (see F-09-03): an already-stale reading (possibly failing a prescription) is labelled `low` while an about-to-expire one is `medium`. Severity should not decrease as the condition worsens, because a text-only agent ranking by severity will deprioritise the unusable reading.
- The alert is recomputed from state each call, so it cannot go stale itself.
