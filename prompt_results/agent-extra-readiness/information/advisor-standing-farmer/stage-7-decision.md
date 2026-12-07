# Stage 7 - Decision

Does reweighted advice change a real `plant_field` or `spray_field` work order?

**Verdict: Not functional.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | advice is exposed | `get_advice` |
| Reachable | yes | generic lines |
| Executed | yes | lines generated |
| Effective | **no** | no work-order planner reads advice lines or `standingWeight` |
| Observable | no field-status delta | `get_field_status` has no advisor input |
| Settled/durable | no | none |
| Repeatable | n/a | no decision |

## Trace

- `advisorAdvice` returns generic lines like "Monitor weather, fields, and equipment condition." (`advisories.ts:83-96`).
- The only advice consumed by a work order is the equipment recommendation (`enablingTool: 'buy_machine'`, `info-advice.ts:768-770`), which comes from the dealer path, not from `standingWeight`.
- No `plant_field`/`spray_field` handler imports `advisorAdvice`, `standingRating` or `standingWeight` (`rg` gives only `advisories.ts`, `info-advice.ts`, `observe.ts`, `public/engine*`).
- Evidence class: source-verified.

## What is broken

Standing cannot alter a planting or spraying work order. The lens's "reweighted advice changes a real work order" step is absent (finding AS-1).
