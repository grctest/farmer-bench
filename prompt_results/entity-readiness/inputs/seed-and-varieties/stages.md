# Stage index and gate matrix — seed and varieties

Audit of `prompts/plan-prompt/input-07-seed-and-varieties.md`, re-derived from current source on 2026-12-29. Source-only pass (`source-verified`); no runtime probe.

| # | Stage | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable | Stage verdict |
|---|---|---|---|---|---|---|---|---|---|
| 1 | [Identity and catalog](stage-01-identity-and-catalog.md) | Yes | Yes | Yes | Partial (`get_crop_guide.varieties`, seed-SKU stub, 1c rounding) | Yes | n/a | Yes | Partially functional |
| 2 | [Purchase and inventory](stage-02-purchase-and-inventory.md) | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Functional (with F-S5, F-S8) |
| 3 | [Application mechanics](stage-03-application-mechanics.md) | Yes | Yes | Yes | Partial (F-S1, F-S3) | Yes | Yes | Yes | Partially functional |
| 4 | [Best and worst use](stage-04-best-and-worst-use.md) | Yes | Yes | Yes | Partial (F-S1 defeats seed-lot quality) | Yes | Yes | Yes | Partially functional |
| 5 | [Enterprise interaction](stage-05-enterprise-interaction.md) | Yes | Yes | Yes | Yes for yield; economic mismatch F-S2 | Yes | Yes | Yes | Partially functional |
| 6 | [Observation and alerts](stage-06-observation-and-alerts.md) | Yes | Yes | Yes | Partial (F-S4, F-S3, no observation alert for seed shortage) | Yes | n/a | Yes | Partially functional |
| 7 | [Failure modes and recovery](stage-07-failure-modes-and-recovery.md) | Yes | Yes | Yes | Yes, except `relicense_seed` schema (F-S5) | Yes | n/a | Yes | Partially functional |
| 8 | [Profit and repeatability](stage-08-profit-and-repeatability.md) | Yes | Yes | Yes | Partial (F-S2) | Yes | Yes | Source-verified only | Not evidenced (no probe) |

## Gate definitions

- **Exposed** — one registry entry, phase/domain correct, provider-visible, schema admits every handler action/argument/alias/required alternative, no placeholder or shadow registration.
- **Reachable** — `availableToolsForState` and phase/domain/inventory/cash prerequisites let an agent arrive.
- **Executed** — dispatcher validation/normalization/idempotency route to the real handler; state mutates; scheduler/Night actually run.
- **Effective** — the intended yield/quality/cost variable changes; dependent reads consume persisted truth.
- **Observable** — status/scouting tools and `buildObservation` disclose inventory, rate, window and the next enabling tool.
- **Settled** — ledger/NAV post once; invariants survive tick, phase and year boundary.
- **Repeatable** — a second cycle/season path works; fixed-seed 365-day run can reach terminal state.

## Evidence-class legend

- `source-verified` — current source/doc claim in this pass.
- `committed-artifact` — prior committed reports/artifacts (not used to establish status).
- `runtime-probed` — not used in this pass.
- `historical` — prior finding IDs (S-1..S-4, FLW-02).

