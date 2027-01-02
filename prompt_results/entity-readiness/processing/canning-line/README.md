# Canning line (FarmBench individual-entity audit)

Audit of the single `canning` value-added processing line against the current source tree on 2026-12-29.

## Verdict

**Functional — every audited finding (F-01 to F-09) is now implemented in the current source tree and verified by targeted regression tests.** See the "Implementation status" section of [findings-and-fixes.md](findings-and-fixes.md) for per-finding evidence.

- Technical support: the canning line is source-wired from `build_processing_line` through `process_value_added_batch`, finished-lot minting, Night shelf-life handling, `sell_direct`/`sell_product`, observation, invariants and NAV. Both High defects are closed: tonne-unit sugar beet is now processable (F-01), and downgraded finished lots price through one shared register authority at both outlets (F-02). The remaining Medium/Low items (idempotency, lot selector, recovery hints, withdrawal lineage, next-tool hints, sold-batch visibility, boundary validation) are also enforced.
- Economic result: source-derived arithmetic on the published constants shows positive gross margin for potato/pumpkin canning (see [stage-09](stage-09-profit-invariants-and-repeatability.md)). The canning profile constants are unchanged and now covered by a regression test.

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
