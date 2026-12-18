# Extension bulletin free advice source entity audit (`extension_bulletin`)

Audit configuration (recorded, not executed): seed `1` (the fixed-mode fallback in `src/farmbench/settings.ts#resolveSeed`), ruleset `realism_v1` (the sole ruleset), opening scenario `standard` ([[src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID]]), horizon 365 days / 1,460 ticks. Evidence is source-first. No dispatcher probe was authorized, so runtime behavior is **not re-probed**; no test or check chain was run and no live model provider was called.

## Verdict

- Overall: **Partially functional**.
- Technical support: **Partially functional** - one exposed and reachable `get_advice` entry, seeded bounded advice, persisted reads and a Night-delivered market signal exist, but a same-day multi-subject read crashes the Night invariant (EXT-01), the owner-hour seam never resets (EXT-02), and non-market topics have no delayed decision artifact (EXT-05).
- Economic: **Not verifiable** without a run. Source-derived: 0¢ cash per read, 0.25 owner-hours per read, 3-day lag, 100 bps sale cap. Extension is the best free advice band (`adviceQualityMultiplier` 0.76) but the price-signal multiplier is an optional, reusable, bounded free option (EXT-03), so entity profitability is not established.

## Documents

One document per section-3 stage of the prompt:

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Identity and published profile | [01-identity-profile.md](01-identity-profile.md) | Fully functional (source-verified) |
| 2 | Zero-fee access and real cost | [02-zero-fee-access-cost.md](02-zero-fee-access-cost.md) | Partially functional |
| 3 | Advice generation and error band | [03-advice-generation-error-band.md](03-advice-generation-error-band.md) | Partially functional |
| 4 | Lag and decision value | [04-lag-decision-value.md](04-lag-decision-value.md) | Partially functional |
| 5 | Conflict and disclosure | [05-conflict-disclosure.md](05-conflict-disclosure.md) | Fully functional (source-verified) |
| 6 | Observation and persistence | [06-observation-persistence.md](06-observation-persistence.md) | Partially functional |
| 7 | Failure modes and recovery | [07-failure-modes-recovery.md](07-failure-modes-recovery.md) | Partially functional |
| 8 | Profit, invariants and repeatability | [08-profit-invariants-repeatability.md](08-profit-invariants-repeatability.md) | Not verifiable economically; technical crash path established |

Findings: [findings-and-fixes.md](findings-and-fixes.md) (1 Critical, 2 High, 3 Medium, 6 Low). Method, evidence classes and constraints: [verification.md](verification.md).

## Evidence classes

Every material claim is labelled **source-verified** (read from current source/docs), **committed-artifact** (a checked-in generated artifact), **runtime-probed** (none in this audit) or **historical** (a prior report or changelog entry, not proof of current behavior).
