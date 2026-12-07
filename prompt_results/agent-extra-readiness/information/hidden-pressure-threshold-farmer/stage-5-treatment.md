# Stage 5 - Treatment

Do `spray_field` and `install_wildlife_control` mutate state and charge the ledger?

**Verdict: Fully functional.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes | `install_wildlife_control` (`src/farmbench/tools/registry/wildlife.ts:114`); `spray_field` in the work-order registry |
| Reachable | yes | `phase: 'M/A/E'` |
| Executed | yes | `installWildlifeControl(...)` (`tools/registry/wildlife.ts:134-143`) |
| Effective | yes | appends a control record; rejects duplicates and caps (`src/farmbench/engine/wildlife.ts:656-664`) |
| Observable | yes | `costCents`, `targets`, payback data (`tools/registry/wildlife.ts:145-154`) |
| Settled/durable | yes | ledger `crop_protection` debit / `cash` credit and updated cash balance (`wildlife.ts:696-728`) |
| Repeatable | yes | deterministic id via `uniquePrefixedId` (`wildlife.ts:690-695`) |

## Trace

- Cost: `max(1, round(acres * costCentsPerAcre))`, refused when cash is short (`wildlife.ts:665-671`).
- State: control appended to `field.wildlife.controls` (`wildlife.ts:709-716`).
- Cash: recomputed from the ledger (`wildlife.ts:726`).
- Efficacy decays and expires (`wildlife.ts:274-293`).
- Docs: `lat.md/precision-agronomy.md:73`.
- Evidence class: source-verified.

## What works

Real state mutation and ledger settlement, with duplicate/cap/economic guards before posting.
