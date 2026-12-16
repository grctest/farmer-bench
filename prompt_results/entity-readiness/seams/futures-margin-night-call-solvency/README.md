# Futures margin → Night call → solvency seam audit

- Prompt: `prompts/plan-prompt/seams-10-futures-margin-night-call-solvency.md`
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon. Source-only; no dispatcher probe authorized or run.
- Claims are `source-verified`; prior audit text is `historical`.

## Overall verdict

**Partially functional** — the Night mark, standing-aware floor, margin deposit, balanced settlement entries and one-count NAV margin asset are wired, but the cure clock mishandles the year boundary, a margin call is never cleared by a market recovery, and the observation points at the wrong tool.

- Technical support: three Medium defects; no money mint found in the settlement arithmetic.
- Economic result: not established; no fixed-seed run was executed.

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Position authority | Pass | [stage-1-position-authority.md](stage-1-position-authority.md) |
| 2 | Night mark | Pass | [stage-2-night-mark.md](stage-2-night-mark.md) |
| 3 | Floor | Pass | [stage-3-floor.md](stage-3-floor.md) |
| 4 | Top-up | Partial | [stage-4-top-up.md](stage-4-top-up.md) |
| 5 | Solvency and NAV | Partial | [stage-5-solvency-and-nav.md](stage-5-solvency-and-nav.md) |

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification record: [verification.md](verification.md)
