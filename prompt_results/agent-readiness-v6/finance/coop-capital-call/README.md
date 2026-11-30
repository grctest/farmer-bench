# Entity-readiness audit — engine-issued co-op capital call and default

Full rewrite against current `src/` and `lat.md/` on 2026-11-28. This folder did not previously exist under `prompt_results`; no prior finding was re-statused.

## Verdict

- **Overall: Partially functional.**
- **Technical support: Partial.** The engine day-30 call, 14-day notice, bounded deferral, one ledger payment path, once-only default write-down, debt marker and standing hit are live. However, two agent-facing tools create parallel call paths (one immediate, one self-scheduled), there is no agent deferral action with a specific cap code, and call/deferral observability is incomplete.
- **Economics: Not verifiable** (source-only; no dispatcher probe).

Persona: fixed seed recorded for any evidence; ruleset `standard`; canonical opening where the agent joins a co-op (`join_coop` buys a 100,000c share), so the engine issues a 10% (10,000c) call on day 30 due day 44; horizon 365 days. Claims **source-verified**; intent docs **committed-artifact**; runtime **not re-probed**.

## Findings summary

5 open: COOP-01/COOP-02 (High), COOP-03/COOP-04 (Medium), COOP-05 (Low). Top: `coop_capital_call` posts cash immediately on any day, bypassing the engine schedule/deferral path; `schedule_coop_capital_call` can create a second call id in the same year.

**Now-fixed items:** none — no prior pack existed at this path.

## Stage index

1 [Identity and authority](stage-01-identity-and-authority.md)
2 [Amount](stage-02-amount.md)
3 [Deferral](stage-03-deferral.md)
4 [Payment](stage-04-payment.md)
5 [Default](stage-05-default.md)
- [Findings and fixes](findings-and-fixes.md) · [Verification](verification.md)
