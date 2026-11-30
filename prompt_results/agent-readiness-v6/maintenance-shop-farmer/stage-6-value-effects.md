# Stage 6 — Value effects — maintenance-shop farmer

**Stage verdict: Partially functional.** Evidence: **source-verified**; runtime **not re-probed**.

Recorded parameters (not probed): `--seed 1`, `standard` ruleset, default opening scenario, 365-day horizon.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class |
|---|---|---|---|---|---|---|
| value basis helpers | engine | `engine/machinery.ts#fullConditionValueCents:395`, `#withRecomputedResale:453` | stable basis; condition applied once | live callers in `crop-completion-harvest.ts:265`, `infrastructure-assets.ts:1147`, `machinery-system.ts:1739` | resale readouts | source-verified |
| event damage | engine | `engine/events.ts:706` | writes `condition: 0` only | no resale recompute | NAV keeps old resale bucket | source-verified |
| `get_upkeep` | read tool | `tools/registry/finance.ts:674` | debt aggregates gated at `:696` | none | standard ruleset omits debt | source-verified |

## Complete trace

Repair and resale quote helpers share a stable condition basis and `withRecomputedResale` is called in several live paths, so repeated low-condition repairs cannot compound NAV there. Two gaps remain: event damage bypasses that recompute (MSH-12) and standard-ruleset upkeep debt is undisclosed (MSH-06).

## Findings touching this stage

- **MSH-12 (Medium) — event damage keeps pre-damage resale** (`events.ts:706`).
- **MSH-06 (Medium) — upkeep debt hidden under `standard`** (`finance.ts:696`).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — MSH-12, MSH-06 remain open in current source. Current relevant symbols: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT`. Historical stage analysis above is retained; no runtime probe was run.
