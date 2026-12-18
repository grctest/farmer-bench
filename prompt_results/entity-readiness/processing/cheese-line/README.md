# Cheese processing line entity audit

- Prompt: `prompts/plan-prompt/processing-01-cheese-line.md`
- Evidence frame (adopted persona, recorded not executed): seed `1`, ruleset `standard`, opening scenario `standard` (`CANONICAL_OPENING_ID`), horizon 365 days / 1,460 ticks (`DAYS_PER_CROP_YEAR = 365`, `PHASES_PER_DAY = 4`).
- Method: source-first static audit of the current codebase. No `bun test`, full check chain, CI check or live model provider. No fixed-seed dispatcher probe was authorized, so runtime behavior was **not re-probed**; all current claims are **source-verified**, prior report text is **historical**, and committed artifacts are not treated as proof of today's behavior.

## Overall verdict

**Partially functional** — the `cheese` line is present in the register, builds from state as a NAV-bearing structure, processes a real raw milk lot at 0.11 yield into uniquely minted `processed_cheese` lots, ages/spoils stock at 60 days with a 0.6 haircut, and is sold only at the engine's 8,500¢/kg price through gated outlets. The core loop is source-verified end to end. It is not fully functional because one advertised recovery path is a phantom tool and three smaller caveats remain (static grade, no batch idempotency key, no `sell_product` lot selector).

- **Technical support:** supported. Core build → process → shelf-life → sale → settle → observe chain has live callers at every seam.
- **Economic result:** not verifiable by runtime. Source-derived arithmetic at full capacity (see stage 9) shows a slightly *negative* per-day operating margin (≈ −3,311¢/day) against catalog milk at 42¢/lb; profitability of the entity is therefore not established by this audit.

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity and line profile | Pass | [stage-1-identity-and-line-profile.md](stage-1-identity-and-line-profile.md) |
| 2 | Build and capital | Pass | [stage-2-build-and-capital.md](stage-2-build-and-capital.md) |
| 3 | Batch processing and lot minting | Partial | [stage-3-batch-processing-and-lot-minting.md](stage-3-batch-processing-and-lot-minting.md) |
| 4 | Shelf life and spoilage | Pass | [stage-4-shelf-life-and-spoilage.md](stage-4-shelf-life-and-spoilage.md) |
| 5 | Sale gate and price authority | Pass | [stage-5-sale-gate-and-price-authority.md](stage-5-sale-gate-and-price-authority.md) |
| 6 | Postharvest interaction | Partial | [stage-6-postharvest-interaction.md](stage-6-postharvest-interaction.md) |
| 7 | Observation and alerts | Pass | [stage-7-observation-and-alerts.md](stage-7-observation-and-alerts.md) |
| 8 | Failure modes and recovery | Partial | [stage-8-failure-modes-and-recovery.md](stage-8-failure-modes-and-recovery.md) |
| 9 | Profit, invariants and repeatability | Not verifiable | [stage-9-profit-invariants-and-repeatability.md](stage-9-profit-invariants-and-repeatability.md) |

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification record: [verification.md](verification.md)
