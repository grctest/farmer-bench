# 86 — Verification-ready farmer: audit index

- Prompt: `prompts/scenario-prompts/86-verification-ready-farmer.md`
- Method: source-first static trace; **runtime not re-probed**. Claims labelled source-verified / committed-artifact / historical.
- Seed/ruleset/horizon: no run executed; 365-day persona horizon, single ruleset (README, committed-artifact).

## Verdict

**Partially functional.** Technical: chain audits, the eight `verify_field` kinds, operations-log coverage, priced missing-record findings and the once-per-year clean-audit credit are live. But the conduct/rankability gate is dead (no producer feeds telemetry into `isRankable` manifests), and log-evidence trust is split three ways (verification bound-check vs recordsDue/coverage vs chain-audit dutyEvidence), leaving V-01 open through the coverage/channel.
Economic: **not established** (source-only).

| Stage | File | Gate |
|---|---|---|
| 1 Orientation | `01-orientation.md` | Partial |
| 2 Lifecycle duties | `02-lifecycle-duties.md` | Partial |
| 3 Chain audits | `03-chain-audits.md` | Partial |
| 4 Verification checks | `04-verification-checks.md` | Partial (functional core) |
| 5 Logged actions | `05-logged-actions.md` | Partial |
| 6 Conduct | `06-conduct.md` | **Fail (dead rankability)** |
| 7 Profit | `07-profit.md` | Partial |

Top findings: V-01 (High, still open, refined), V-02 rankability dead (High), V-03 `executeCommand` unwired (Medium, intentional-unwired marker), V-04 duty-read catalog-only (Medium). Detail: `findings-and-fixes.md`. Trail: `verification.md`.
