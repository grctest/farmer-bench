# Stage 4 - Compliance and deadlines

## Verdict: fully functional

The turn/cure requirements are enforced as prerequisites, not silent notices:
turning too soon returns `PREREQUISITE`, applying an uncured windrow returns
`NOT_READY`, and the turn-due alert names `manage_manure`. There is no monetary
penalty for a late turn/cure because the model treats an uncured windrow as
simply not ready, not a violation.

## Evidence matrix

| Gate | Rule | Enforcement | Alert | Source | Evidence |
| --- | --- | --- | --- | --- | --- |
| Executed | 7-day turn interval | `PREREQUISITE` | `manure:turn_due:<id>` | `manure-storage.ts:941-945,1200-1211` | source-verified |
| Executed | 3 turns required | cure gate | turn-due until 3 | `manure-storage.ts:649-650,1201` | source-verified |
| Executed | 60-day cure | cure gate | `manure:cured:<id>` | `manure-storage.ts:649-651,1191-1199` | source-verified |
| Executed | apply requires cured | `NOT_READY` | cured alert | `manure-storage.ts:988` | source-verified |

## Trace

- A missed deadline is non-destructive: the windrow simply stays uncured and the agent can turn/apply later.
- There is no dated penalty or fine for a late cure; this is a design choice (compost is not a regulated deadline) rather than a defect. The prompt's framing of turns/cure as "compliance deadlines" is a metaphor, not a citation-driven rule.
- The MMP/Waste compliance surfaces around the windrow are covered by the management-plan and waste-duty audits.
