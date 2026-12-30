# Stages — curing line

Single-entity audit of the `curing` value-added processing line (`prompts/plan-prompt/processing-05-curing-line.md`).

| Stage | Document | Verdict |
|---|---|---|
| 1. Identity and line profile | [stage-01](stage-01-identity-and-line-profile.md) | Pass |
| 2. Build and capital | [stage-02](stage-02-build-and-capital.md) | Pass |
| 3. Batch processing and lot minting | [stage-03](stage-03-batch-processing-and-lot-minting.md) | Partial |
| 4. Shelf life and spoilage | [stage-04](stage-04-shelf-life-and-spoilage.md) | Pass |
| 5. Sale gate and price authority | [stage-05](stage-05-sale-gate-and-price-authority.md) | Partial |
| 6. Postharvest interaction | [stage-06](stage-06-postharvest-interaction.md) | Partial |
| 7. Observation and alerts | [stage-07](stage-07-observation-and-alerts.md) | Partial |
| 8. Failure modes and recovery | [stage-08](stage-08-failure-modes-and-recovery.md) | Partial |
| 9. Profit, invariants and repeatability | [stage-09](stage-09-profit-invariants-and-repeatability.md) | Source-wired; economics by source arithmetic |

Every stage document carries its own evidence matrix and trace; the whole-prompt source-anchor check is in [verification.md](verification.md) and the ranked findings are in [findings-and-fixes.md](findings-and-fixes.md).

## Evidence classes

- `source-verified` — derived from the current `src/` and `lat.md/` tree.
- `committed-artifact` — a committed file, test or report (treated as dated only).
- `runtime-probed` — not used; no fixed-seed dispatcher probe was run.
- `historical` — prior report contents (not used to establish status).

