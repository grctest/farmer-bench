# Canning processing line — individual-entity audit (FarmBench)

- Prompt: `prompts/plan-prompt/processing-03-canning-line.md`
- Entity: the `canning` processing/postharvest line (Canning) — capital line, real batch/lot minting, shelf-life spoilage, engine price/gate, postharvest interaction, observation and economics.
- Evidence frame (recorded, **not executed**): fixed seed `1`, ruleset `standard`, opening scenario `standard`, horizon 365 days / 1,460 ticks. **No fixed-seed public-dispatcher probe was run** (operator authorization not given); runtime behavior was not re-probed. No `bun test`, check chain, or live model provider was used.
- Claim labels: every current statement below is **source-verified** (derived from current source/docs). Prior-audit statements are **historical** leads only. No current claim is **runtime-probed** or treated as a **committed-artifact** proof of today's behavior.

## Overall verdict

**Partially functional** — the core loop (build → consume a real raw lot → mint a `processed_canning` lot → sell at the engine price) is present, exposed and source-reachable, but two High gaps remain: the finished lot takes the line's static `preserved` grade instead of persisted source quality, and the only advertised recovery path for a built line (`decommission_processing_line`) is a phantom enabling tool with no registered tool behind it.

- **Technical support:** core loop present; 2 High, 3 Medium, 2 Low findings. Build, price authority, sale gates, Night spoilage, observation and invariants are source-verified. Idempotency and finished-lot selector remain open (Medium). Within a single 365-day horizon, 365-day shelf-life spoilage is unreachable by source arithmetic (Medium limitation).
- **Economic result (reported separately):** source-derived unit economics are strongly positive conditional on raw produce at catalog base price (about +94,451¢ per full-capacity day against 3,200,000¢ capital; ~34 full-capacity days to pay back capital). This is arithmetic, not a seeded run; **entity profitability is not established**. See [stage-09](stage-09-profit-invariants-and-repeatability.md).

## Index

| Stage | Document | Verdict |
|---|---|---|
| 1. Identity and line profile | [stage-01](stage-01-identity-and-line-profile.md) | Pass |
| 2. Build and capital | [stage-02](stage-02-build-and-capital.md) | Pass |
| 3. Batch processing and lot minting | [stage-03](stage-03-batch-processing-and-lot-minting.md) | Partial (F-01, F-03) |
| 4. Shelf life and spoilage | [stage-04](stage-04-shelf-life-and-spoilage.md) | Partial (F-05) |
| 5. Sale gate and price authority | [stage-05](stage-05-sale-gate-and-price-authority.md) | Partial (F-04, F-07) |
| 6. Postharvest interaction | [stage-06](stage-06-postharvest-interaction.md) | Partial (F-01) |
| 7. Observation and alerts | [stage-07](stage-07-observation-and-alerts.md) | Pass |
| 8. Failure modes and recovery | [stage-08](stage-08-failure-modes-and-recovery.md) | Partial (F-02, F-06) |
| 9. Profit, invariants and repeatability | [stage-09](stage-09-profit-invariants-and-repeatability.md) | Not verifiable (source arithmetic only) |

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, positive/negative regression scenarios, and "Resolved since prior audit".
- [verification.md](verification.md) — method, source files inspected, evidence labels and limits.
