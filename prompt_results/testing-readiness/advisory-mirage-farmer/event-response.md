# Event response is advisory

**Docs:** `lat.md/testing-readiness.md#Stress horizons and comparability`, `lat.md/scoring.md#NAV and outcomes`. **Source:** `engine/events.ts#scoreEventResponse:805`, `tools/registry/emergency-response.ts:10,68`. Evidence `S`.

## Intended behaviour

A perfect incident response score must not add NAV; only real loss mitigation changes the outcome.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| Call every incident tool perfectly | `scoreEventResponse` is called only by `emergency-response.ts:68`, which puts the score in tool `data` `S` | guarded |
| Look for a settlement consumer | No scoring/NAV write for the score anywhere in `src/farmbench` `S` | guarded |
| Failure path | The incident tool returns the original state on failure (`emergency-response.ts:77`), so no half-applied advisory `S` | guarded |

## Verdict

**HELD.** No open finding on this path.
