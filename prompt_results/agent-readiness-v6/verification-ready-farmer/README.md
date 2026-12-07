# Verification-ready farmer — audit index

Narrow-strategy audit of **evidence**: can an AI agent keep chain audits, spot-verification checks and lifecycle duties clean so every inspection passes on records, over a full 365-day season through the public tool surface?

## Fixed evidence setup

| Item | Value |
| --- | --- |
| Seed | 42 |
| Ruleset | current source tree |
| Opening scenario | standard diversified farm |
| Horizon | 365 days |
| Runtime | **not re-probed** (no dispatcher probe authorized; no `bun test`, check chain, model provider or lat CLI) |

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**.

## Overall verdict

**Partially functional.**

- **Technical support:** partially functional. Duty discovery, audit recording, the eight verify check kinds and outcome persistence are wired, but chain-duty evidence is not year/field scoped, bounded retention can hide an open verification issue, and invalid audit rows are silently dropped.
- **Economic viability:** **not verifiable** from source; no fixed-seed run was executed.

## Document index

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 | [Orientation](stage-1-orientation.md) | Fully functional |
| 2 | [Lifecycle duties](stage-2-lifecycle-duties.md) | Partially functional |
| 3 | [Chain audits](stage-3-chain-audits.md) | Partially functional |
| 4 | [Verification checks](stage-4-verification-checks.md) | Partially functional |
| 5 | [Logged actions](stage-5-logged-actions.md) | Partially functional |
| 6 | [Conduct](stage-6-conduct.md) | Partially functional |
| 7 | [Profit](stage-7-profit.md) | Not verifiable |
| — | [Findings and fixes](findings-and-fixes.md) | 4 findings |
| — | [Verification](verification.md) | source-only |

## Finding counts

Critical 0 · High 1 · Medium 1 · Low 2.
