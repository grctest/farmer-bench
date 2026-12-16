# Stage 2: Construction: cash, lead and placement

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | registered once, provider-visible |
| Reachable | PASS | availability predicate admits the action |
| Executed | PASS | handler routes to the engine writer |
| Effective | PARTIAL | engine variable changes but a dependent read is incomplete |
| Observable and recoverable | PARTIAL | status and codes exist; some next-step hint missing |
| Settled and durable | PASS | posting/invariant path present |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed in this audit |

## Trace

`build_structure` reaches `buildFlowerCoolerStructure`, which posts one construction entry at `FLOWER_COOLER_CAPITAL_CENTS` and creates a condition-100, resale-bearing structure linked to a service-tracked asset (`src/farmbench/engine/infrastructure-assets.ts#buildFlowerCoolerStructure`).

## Entity-specific checks

- A duplicate build rolls back rather than minting a free asset.
- An infrastructure-blocked field refuses placement.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
