# Extreme-events / compound-disaster crisis farmer - testing-readiness record

Prompt: `prompts/testing_prompts/14-extreme-events-crisis-farmer.md` (file 14 of 15).

## Scenario

- Fixed seed: `1`; one crop year with extreme packs enabled and a compound-disaster campaign.
- Evidence labels: **source-verified** (read this session), **committed-artifact** (catalog data), **historical** (`CHANGELOG.md`). No **runtime probe**: FarmBench requires Bun and this environment has only Node; no event season was executed.

## Documents

| Document | Covers |
|---|---|
| [lifecycle-and-magnitude.md](lifecycle-and-magnitude.md) | event rolling/staging/activity, magnitude ceiling, stock-out, work windows |
| [incidents-aid-and-response.md](incidents-aid-and-response.md) | incident playbooks, losses, disaster aid, insurance notice |
| [findings-and-fixes.md](findings-and-fixes.md) | ranked findings with exact fixes |

## Headline

Events are reachable (every catalog hazard has a non-zero annual probability), bounded (magnitude ceiling 1.5, loss capped at quoted exposure), and observable (staged watch/warning notices with days-to-onset and enabling tools). Incidents have ordered paid playbooks with one loss charge per missed deadline. The gap is that `scoreEventResponse` is only an advisory readout in the emergency-response tool - it does not feed the benchmark score or conduct profile, so "response quality is scored" is not true at the scoring layer; ignoring events is punished economically instead.
