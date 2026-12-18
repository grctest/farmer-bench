# Futures margin → Night call → solvency seam audit

- Prompt: `prompts/plan-prompt/seams-10-futures-margin-night-call-solvency.md`
- Persona / evidence frame: an AI agent auditing one narrow seam through the public tool surface. Fixed seed **1**, `standard` ruleset, default opening scenario, **365-day** (1,460-tick) horizon. Recorded, not executed.
- Method: **source-first static audit**. No `bun test`, no full check chain, no live model provider, no dispatcher probe (runtime probing not authorized). All current claims are **source-verified**; the previous report in this folder is **historical** lead only. No **runtime-probed** or **committed-artifact** success claim is made.

## Overall verdict

**Partially functional** — the Night mark, the standing-aware floor, the margin deposit, the balanced settlement entries and the one-count NAV margin asset are all live in current source; but the cure clock is day-scoped and collapses at the year boundary, a margin call is never cleared by a market recovery, and the cure decision/readout disagree about the mark while the readout names the wrong enabling tool. Source-derived arithmetic confirms no cash is minted, but no runtime run proves the full loop.

- **Technical support:** three Medium defects (F1, F2, F3); no unbalanced-ledger or money-mint defect found in the settlement arithmetic.
- **Economic result:** **not established** — no fixed-seed run or dispatcher probe was executed; source arithmetic proves solvency bookkeeping is balanced but cannot prove a dispatcher path succeeds.

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Position authority | Pass | [stage-1-position-authority.md](stage-1-position-authority.md) |
| 2 | Night mark | Pass | [stage-2-night-mark.md](stage-2-night-mark.md) |
| 3 | Floor | Pass | [stage-3-floor.md](stage-3-floor.md) |
| 4 | Top-up | Partial | [stage-4-top-up.md](stage-4-top-up.md) |
| 5 | Solvency and NAV | Pass | [stage-5-solvency-and-nav.md](stage-5-solvency-and-nav.md) |

Findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md) · Verification record: [verification.md](verification.md)

## Finding counts by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 0 | — |
| Medium | 3 | F1, F2, F3 |
| Low | 0 | — |

Top findings: **F1** cure deadline cross-year collapse; **F3** margin call survives market recovery; **F2** deposit cure uses a stale mark and the readout names `buy_futures` instead of `deposit_futures_margin`.
