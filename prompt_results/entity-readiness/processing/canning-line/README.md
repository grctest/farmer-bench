# Canning line (FarmBench individual-entity audit)

Audit of the single `canning` value-added processing line against the current source tree on 2026-12-29.

## Verdict

**Partially functional.**

- Technical support: the canning line is source-wired from `build_processing_line` through `process_value_added_batch`, finished-lot minting, Night shelf-life handling, `sell_direct`/`sell_product`, observation, invariants and NAV. Two High defects prevent a fully functional verdict: tonne-unit sugar beet cannot be processed, and downgraded finished lots price differently at `sell_direct` and `sell_product`.
- Economic result: source-derived arithmetic on the published constants shows positive gross margin for potato/pumpkin canning (see [stage-09](stage-09-profit-invariants-and-repeatability.md)). No fixed-seed runtime season was executed, so this is not a runtime profitability claim.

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
| 3. Batch processing and lot minting | Partial (High: tonne input dead; Medium: no idempotency key) | [stage-03](stage-03-batch-processing-and-lot-minting.md) |
| 4. Shelf life and spoilage | Pass with horizon caveat (source-verified) | [stage-04](stage-04-shelf-life-and-spoilage.md) |
| 5. Sale gate and price authority | Partial (High: outlet grade-price parity) | [stage-05](stage-05-sale-gate-and-price-authority.md) |
| 6. Postharvest interaction | Partial (grade/value feed through; withdrawal lineage over-reaches) | [stage-06](stage-06-postharvest-interaction.md) |
| 7. Observation and alerts | Partial (capacity/age/shelf life exposed; next-tool hint incomplete) | [stage-07](stage-07-observation-and-alerts.md) |
| 8. Failure modes and recovery | Partial (specific codes; missing/incorrect recovery hints) | [stage-08](stage-08-failure-modes-and-recovery.md) |
| 9. Profit, invariants and repeatability | Source-wired; economics positive by arithmetic; not runtime-probed | [stage-09](stage-09-profit-invariants-and-repeatability.md) |

## Finding summary

| Id | Severity | Finding |
|---|---|---|
| F-01 | High | Advertised `sugar_beet` canning input is dead because `rawLotQuantityKg` has no tonne conversion. |
| F-02 | High | Downgraded finished lots price differently at `sell_direct` and `sell_product`. |
| F-03 | Medium | `process_value_added_batch` has no idempotency key; retries consume more source. |
| F-04 | Medium | `sell_product` has no lot selector and silently ignores `lotId`. |
| F-05 | Medium | Expired finished-good recovery hints are wrong or missing across outlets. |
| F-06 | Medium | Crop-derived canning batches can inherit an unrelated herd withdrawal. |
| F-07 | Low | Healthy lines/lots lack an explicit next-enabling-tool hint. |
| F-08 | Low | Sold batches can remain visible in status/alerts until the next Night. |
| F-09 | Low | `process_value_added_batch` advertises an ignored `quantity`; empty required args hit domain errors. |

Full detail and fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- Stage documents `stage-01` through `stage-09`
