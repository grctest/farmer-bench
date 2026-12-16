# Cheese processing line entity audit

- Prompt: `prompts/plan-prompt/processing-01-cheese-line.md`
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon. Source-only; no dispatcher probe authorized or run.
- Claims are `source-verified`; prior audit text is `historical`.

## Overall verdict

**Partially functional** — the line profile, capital build, batch minting, shelf-life write-down, engine price and sale gate exist, but the finished lot takes the line's static grade instead of source quality and the batch action has no idempotency key.

- Technical support: core loop present; one High quality-authority gap and Medium idempotency/sale-selector gaps.
- Economic result: not established. Source arithmetic at full capacity: 120 kg/day × 0.11 = 13.2 kg cheese/day × 8,500c = 112,200c/day gross against 9,000,000c capital and per-kg labour (18 min × rate) + 420c energy; no fixed-seed run was executed.

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity and line profile | Pass | [stage-1-identity-and-line-profile.md](stage-1-identity-and-line-profile.md) |
| 2 | Build and capital | Pass | [stage-2-build-and-capital.md](stage-2-build-and-capital.md) |
| 3 | Batch processing and lot minting | Partial | [stage-3-batch-processing-and-lot-minting.md](stage-3-batch-processing-and-lot-minting.md) |
| 4 | Shelf life and spoilage | Pass | [stage-4-shelf-life-and-spoilage.md](stage-4-shelf-life-and-spoilage.md) |
| 5 | Sale gate and price authority | Partial | [stage-5-sale-gate-and-price-authority.md](stage-5-sale-gate-and-price-authority.md) |
| 6 | Postharvest interaction | Partial | [stage-6-postharvest-interaction.md](stage-6-postharvest-interaction.md) |
| 7 | Observation and alerts | Pass | [stage-7-observation-and-alerts.md](stage-7-observation-and-alerts.md) |
| 8 | Failure modes and recovery | Partial | [stage-8-failure-modes-and-recovery.md](stage-8-failure-modes-and-recovery.md) |
| 9 | Profit, invariants and repeatability | Not verifiable | [stage-9-profit-invariants-and-repeatability.md](stage-9-profit-invariants-and-repeatability.md) |

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification record: [verification.md](verification.md)
