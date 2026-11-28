# extension bulletin

Individual-entity agentic-readiness audit, re-run against current `src/` and `lat.md/`.

| Field | Value |
|---|---|
| Overall verdict | **Partially functional** |
| Technical support | **Partially functional** |
| Economic viability | **Not verifiable** |
| Evidence | source-verified; runtime not re-probed |
| Prompt | `prompts/plan-prompt/` (see persona record in each stage) |

## Stage documents

- [Stage 1 — Identity and published profile](stage-01-identity-profile.md)
- [Stage 2 — Zero-fee access and real cost](stage-02-zero-fee-real-cost.md)
- [Stage 3 — Advice generation and error band](stage-03-advice-error-band.md)
- [Stage 4 — Lag and decision value](stage-04-lag-decision-value.md)
- [Stage 5 — Conflict and disclosure](stage-05-conflict-disclosure.md)
- [Stage 6 — Observation and persistence](stage-06-observation-persistence.md)
- [Stage 7 — Failure modes and recovery](stage-07-failure-recovery.md)
- [Stage 8 — Profit, invariants and repeatability](stage-08-profit-invariants-repeatability.md)

## Consolidated results

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, positive/negative regressions, now-fixed items
- [verification.md](verification.md) — seven gates, symbols opened, evidence-class ledger, what was not verified

## Top findings

- EB-01/02 (Medium): capped price effect; owner-hours and 3-day lag make 'free' non-costless.
- EB-03 (Medium): economic value of a noisy free read not verifiable.
- EB-04 (Low): table-sourced accuracy/band needs a forgery regression.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
