# Stage 2: Scoring — body-condition-reserve-farmer

## Stage verdict

Fully functional

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | BCS + `bcsTrend` helpers | source-verified |
| Reachable | Species/detail prerequisites | source-verified |
| Executed | Weight-based vs health-derived condition | source-verified |
| Effective | Bounded history starts from real scores; Night updates | source-verified |
| Observable | Trend in status/observation | source-verified |
| Settled | Condition feeds welfare | source-verified |
| Repeatable | History bounded | source-verified |

## Trace (source-verified)

`bodyConditionScore`/`bcsTrend` derive bounded history per species/detail level; weight-based condition vs health-derived (`conditionScoreFromHealth`) is distinguished and published through `herdStatus`.

## Positive path

A trend is computed from persisted scores and updated at Night.

## Negative / guard path

No condition data yields no fabricated trend.

## Exact source symbols

- `engine/livestock-depth.ts#bodyConditionScore#bcsTrend`
- `engine/livestock-reserves.ts#conditionScoreFromHealth`

## Stage finding

- None.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`.
Changed files: `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-constants.ts`, `src/farmbench/tools/livestock/registry-livestock-depth.ts`. Historical stage analysis above is retained; no runtime probe was run.
