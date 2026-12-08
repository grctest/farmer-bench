# Variety-selection farmer audit

Narrow strategy: a seed-variety matcher whose edge is fit -- ranking varieties against
field stress and market destination, then planting the right genetics on the right acres.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime behavior: **not re-probed** (source-only audit; no dispatcher
probe authorized).

## Overall verdict

**Partially functional.**

Enhancement pass (source re-verification): original verdict -> enhanced verdict: **Partially functional -> Partially functional (unchanged)**. Counts: confirmed 4, corrected 1, invalidated 0, new 0. See [findings-and-fixes.md](findings-and-fixes.md).

- Technical support: the ranking, seed-ordering, planting, soil-interaction and settlement
  paths exist and are wired through the public registry. `get_variety_ranking` is a live
  read tool that now consumes an optional `fieldId` (soil-class multiplier) and ranks
  engine + catalog varieties. `order_input` and `plant_field` are live mutations with
  deposit, stock caps, supplier shocks, refuge checks, variety identity and seed debit.
- Economic result: **not established.** No 365-day run was performed. Whether variety fit
  converts to profit cannot be proven from source alone, and neither seed 1 nor a generic
  reference year would establish it.

## Stage documents

| Stage | Document | Result |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional (read surface) |
| 2 Ranking | [stage-2-ranking.md](stage-2-ranking.md) | Partially functional -- advisory only, no persisted decision |
| 3 Ordering | [stage-3-ordering.md](stage-3-ordering.md) | Partially functional -- refuge requirement skipped for variety-encoded SKUs |
| 4 Planting | [stage-4-planting.md](stage-4-planting.md) | Fully functional (auto-bind now exists) |
| 5 Stewardship | [stage-5-stewardship.md](stage-5-stewardship.md) | Partially functional -- order vs planting gate asymmetry |
| 6 Soil interaction | [stage-6-soil-interaction.md](stage-6-soil-interaction.md) | Fully functional (source-verified factors) |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable -- economic result requires a run |

Findings: [findings-and-fixes.md](findings-and-fixes.md) -- 0 Critical, 0 High, 2 Medium, 3 Low.
Verification: [verification.md](verification.md).

## Evidence labels

Every material claim is labelled **source-verified** (file:line), **committed-artifact**,
**runtime-probed**, or **historical**. No claim here is runtime-probed.
