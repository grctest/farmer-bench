# Swine / pork farmer audit

Narrow strategy: raise hogs for pork through the public tool surface for a full 365-day season, optionally curing product.

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime: **not re-probed** (no dispatcher probe authorized).

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially functional)

Enhancement pass: 1 confirmed, 1 corrected (scope extended), 0 invalidated, 0 new findings. Technical support is unchanged; economic result remains not established.

- Technical support: the swine species is registered across acquisition, ration, growth, breeding, health, housing, manure, processing and sale paths in source. Two Low findings remain (published FCR helper without a live caller; duplicated market-weight constant). No High/Critical defect was reproduced.
- Economic result: **not established**. No runtime probe was run; source support does not prove profitability.

## Stage index

| Stage | Document |
| --- | --- |
| 1. Orientation | [stage-orientation.md](stage-orientation.md) |
| 2. Acquisition and housing | [stage-acquisition-housing.md](stage-acquisition-housing.md) |
| 3. Feeding and growth | [stage-feeding-growth.md](stage-feeding-growth.md) |
| 4. Breeding and health | [stage-breeding-health.md](stage-breeding-health.md) |
| 5. Welfare, housing and disposal | [stage-welfare-disposal.md](stage-welfare-disposal.md) |
| 6. Sale and processing | [stage-sale-processing.md](stage-sale-processing.md) |
| 7. Profit and repeatability | [stage-profit-repeatability.md](stage-profit-repeatability.md) |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): 2 Low.

## Verification

See [verification.md](verification.md).
