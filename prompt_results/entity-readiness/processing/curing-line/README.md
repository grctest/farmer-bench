# Curing line (FarmBench individual-entity audit)

Audit of the single `curing` value-added processing line against the current source tree on 2026-12-29.

## Verdict

**Partially functional.**

- Technical support: the curing line is source-wired from `build_processing_line` through `process_value_added_batch`, finished-lot minting, Night shelf-life handling, `sell_direct`/`sell_product`, observation, invariants and NAV. Three material defects stop a fully-functional verdict: the source-grade downgrade never reaches the finished-good sale price (**F-02**), `process_value_added_batch` can return two unregistered result codes that the dispatcher turns into `HARNESS_ERROR` (**F-04**), and six of the ten advertised `curing` input aliases are unreachable (**F-01**).
- Economic result: source-derived arithmetic on the published constants shows a positive gross margin for the reachable lb-meat inputs (see [stage-09](stage-09-profit-invariants-and-repeatability.md)). No fixed-seed runtime season was executed, so this is not a runtime profitability claim.

## Evidence scenario

- Seed: `1` (recorded for reproducibility; not executed)
- Ruleset: `realism_v1` (default `run-config` ruleset)
- Opening scenario: default `buildStartingState` opening (10,000,000¢ starting cash, 1 crop year)
- Horizon: 365 days × 4 phases = 1,460 ticks
- Evidence classes used: `source-verified` throughout; no `runtime-probed` claims. Prior report contents are treated as `historical` only.

## Stage results

| Stage | Result | Document |
|---|---|---|
| 1. Identity and line profile | Pass (source-verified) | [stage-01](stage-01-identity-and-line-profile.md) |
| 2. Build and capital | Pass (source-verified) | [stage-02](stage-02-build-and-capital.md) |
| 3. Batch processing and lot minting | Partial (High: input aliases dead; Medium: no idempotency key) | [stage-03](stage-03-batch-processing-and-lot-minting.md) |
| 4. Shelf life and spoilage | Pass (source-verified; 90-day life reachable inside one season) | [stage-04](stage-04-shelf-life-and-spoilage.md) |
| 5. Sale gate and price authority | Partial (High: source grade never priced) | [stage-05](stage-05-sale-gate-and-price-authority.md) |
| 6. Postharvest interaction | Partial (grade/value feed; postharvest lines are not product-gated) | [stage-06](stage-06-postharvest-interaction.md) |
| 7. Observation and alerts | Partial (capacity/age/shelf life exposed; no next-tool hint) | [stage-07](stage-07-observation-and-alerts.md) |
| 8. Failure modes and recovery | Partial (specific codes; unregistered codes and wrong hints) | [stage-08](stage-08-failure-modes-and-recovery.md) |
| 9. Profit, invariants and repeatability | Source-wired; economics positive by arithmetic; not runtime-probed | [stage-09](stage-09-profit-invariants-and-repeatability.md) |

## Finding summary

| Id | Severity | Finding |
|---|---|---|
| F-01 | Medium | Six of ten advertised `curing` input aliases are unreachable (`meat`/`beef`/`broiler` have no catalog product; `beef-calf`/`cull-cow`/`spent-hens` are head-priced and cannot be booked as kg). |
| F-02 | High | The source-grade downgrade is recorded but never priced: both outlets sell a downgraded finished lot at the flat 3,000¢/kg. |
| F-03 | Medium | A raw meat lot with no `sourceHerdId` inherits the longest withdrawal from *any* herd on the farm. |
| F-04 | Medium | `processValueAddedBatch` returns unregistered `RESIDUE_HOLD_ACTIVE` / `NO_PROVENANCE` codes that the dispatcher converts to `HARNESS_ERROR`. |
| F-05 | Medium | Expired finished-good recovery hints are wrong or missing across outlets. |
| F-06 | Medium | `sell_product` has no lot selector for finished goods and silently ignores `lot_id`. |
| F-07 | Medium | `process_value_added_batch` has no idempotency key; a retry can consume more source. |
| F-08 | Low | Healthy line/batch state has no explicit next-enabling-tool hint; sold batches stay visible until Night. |
| F-09 | Low | Provider schema advertises ignored arguments and required args are not enforced at the boundary. |
| F-10 | Low | Produce postharvest lines are not product-gated: a raw meat lot can take a wash/pack premium before curing. |

Full detail and fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- Stage documents `stage-01` through `stage-09`
- [stages.md](stages.md)

