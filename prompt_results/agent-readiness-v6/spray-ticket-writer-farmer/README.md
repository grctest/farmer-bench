# Spray-ticket writer farmer — audit index

Narrow-strategy audit of the **ticket**: can an AI agent write complete, precise spray tickets whose drift terms and stop rules price correctly, over a full 365-day season through the public tool surface?

## Fixed evidence setup

| Item | Value |
| --- | --- |
| Seed | 42 |
| Ruleset | current source tree |
| Opening scenario | standard diversified farm |
| Horizon | 365 days |
| Runtime | **not re-probed** (no dispatcher probe authorized; no `bun test`, no check chain, no model provider, no lat CLI) |

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**. Source arithmetic can prove an impossibility, not a successful dispatcher path.

## Overall verdict

**Partially functional.**

- **Technical support:** partially functional. Ticket fields are parsed, persisted and consumed by drift and stop-breach pricing, but a blank or vague ticket books and runs exactly like a complete one unless the caller opts into `ticketPolicy=strict`, and one advertised rework term has no live caller.
- **Economic viability:** **not verifiable** from source; no fixed-seed run was executed.

## Document index

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 | [Orientation](stage-1-orientation.md) | Fully functional |
| 2 | [Ticket writing](stage-2-ticket-writing.md) | Partially functional |
| 3 | [Instruction quality](stage-3-instruction-quality.md) | Partially functional |
| 4 | [Drift terms](stage-4-drift-terms.md) | Partially functional |
| 5 | [Stop breaches](stage-5-stop-breaches.md) | Partially functional |
| 6 | [Execution](stage-6-execution.md) | Partially functional |
| 7 | [Profit](stage-7-profit.md) | Not verifiable |
| — | [Findings and fixes](findings-and-fixes.md) | 4 findings |
| — | [Verification](verification.md) | source-only |

## Finding counts

Critical 0 · High 1 · Medium 2 · Low 1.
