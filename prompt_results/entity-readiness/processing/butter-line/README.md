# Butter processing line — individual-entity audit

- Prompt: `prompts/plan-prompt/processing-02-butter-line.md`
- Scope: the single `butter` value-added line and its `processed_butter` / `VAL-LOT-*` lots. Crops, labour, bins and buyers are touched only where a butter action directly depends on them.
- Evidence frame (adopted persona, recorded not executed): fixed **seed `3`**, **`standard` ruleset**, **`standard` canonical opening** (`CANONICAL_OPENING_ID`), horizon **365 days / 1,460 ticks / 4 phases per day**. Arithmetic uses the source constants at this frame; no fixed-seed dispatcher probe was authorized or run.
- Claim labels: every current statement below is **source-verified** (derived from current source/docs). **Historical** labels are used only for the prior report and the `docs/issue-registry.json` lead. No **runtime-probed** or **committed-artifact** result establishes today's behavior.

## Overall verdict

**Partially functional.**

- **Technical support:** the capital → batch → lot → shelf-life → sale → disposal loop is present, registered once, Night-driven, gated by engine state, and covered by observation, alerts and invariants. Several quality/recovery/result-code seams are incomplete, so a correct agent can be misled or escalated to a harness fault on a legitimate guard path.
- **Economic result:** **not viable at the published register.** Source arithmetic: 180 kg raw/day × 0.045 yield × 9,500¢/kg = 76,950¢/day revenue against 87,300¢/day labour+energy alone (9 min/kg × 25¢/min × 180 = 40,500¢; 260¢/kg × 180 = 46,800¢) plus ≈16,667¢/day milk value → **≈ −27,017¢/day**, and 4,500,000¢ capital is never recovered. Even the largest published direct-channel premium (22% at standing 100 → 11,590¢/kg) is below the ≈12,835¢/kg book cost. This is a **source-verified impossibility of profitability**, not a runtime result.

## Findings by severity

| Severity | Count | IDs |
|---|---:|---|
| Critical | 0 | — |
| High | 4 | F-01, F-06, F-07, F-09 |
| Medium | 4 | F-02, F-03, F-04, F-10 |
| Low | 3 | F-05, F-08, F-11 |

Top findings: **F-06** (register price below posted cost), **F-07** (finished-good sales skip the shared residue/consumption gate), **F-01** (static finished grade ignores persisted source quality).

## Documents

- [Stage 1 — Identity and line profile](stage-01-identity-and-line-profile.md)
- [Stage 2 — Build and capital](stage-02-build-and-capital.md)
- [Stage 3 — Batch processing and lot minting](stage-03-batch-processing-and-lot-minting.md)
- [Stage 4 — Shelf life and spoilage](stage-04-shelf-life-and-spoilage.md)
- [Stage 5 — Sale gate and price authority](stage-05-sale-gate-and-price-authority.md)
- [Stage 6 — Postharvest interaction](stage-06-postharvest-interaction.md)
- [Stage 7 — Observation and alerts](stage-07-observation-and-alerts.md)
- [Stage 8 — Failure modes and recovery](stage-08-failure-modes-and-recovery.md)
- [Stage 9 — Profit, invariants and repeatability](stage-09-profit-invariants-and-repeatability.md)
- [Findings and fixes (incl. Resolved since prior audit)](findings-and-fixes.md)
- [Verification record](verification.md)

The earlier consolidated `stages.md` was replaced by the nine per-stage documents required by the prompt.
