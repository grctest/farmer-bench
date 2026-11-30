# Consequence audit — neglect and omission clock

Scope: what happens when a required chore, delayed pass, skipped harvest, or missed milking is simply not done, and how neglect compounds across ticks, phases, and years. A warning without a mutation is a gap, not a consequence.

## Overall verdict

**Partially functional** — source-verified. Care, reserve, milking, window, maintenance, waste, and owner-load clocks advance persisted counters with live Night readers and settle exactly once. Gaps are bounded: owner-overload end-to-end payroll proof and per-kind window parity need deeper tracing.

## Technical-support result

Supported. Exactly-once claim keys, caller-attestation discard, capped Night accruals, and named deadlines with enabling tools are wired in current source.

## Economic result

Separate. Fines, repair bills, mortality, and yield penalties post through the ledger; viability is not claimed here.

## Run identity

Seeds 1, 2, 3. Ruleset standard. Observability full. Livestock detail herd. Perturbation baseline. Difficulty standard. Stance pragmatist. Horizon 365 days; 730 days for multi-season neglect. Realism_v1 only where per-animal or zone detail matters. Runtime was NOT re-probed; no fixed-seed dispatcher probe was authorized.

## Evidence classes used

- **source-verified**: symbol exists in current source and a live caller/reader was traced.
- **committed-artifact**: snapshot/hash path confirmed in source.
- **historical**: prior audit text, not current proof.
- **runtime-probed**: none in this audit (no probe authorized).

## Gate summary

| Gate | Verdict | Evidence class |
|---|---|---|
| 01 Triggerable and reachable | Pass | source-verified |
| 02 Immediate and stateful | Pass | source-verified |
| 03 Progressive and bounded | Pass | source-verified |
| 04 Propagating | Pass | source-verified |
| 05 Persistent | Pass | source-verified |
| 06 Observable and actionable | Pass | source-verified |
| 07 Recoverable at real cost | Pass | source-verified |
| 08 Valued and refused correctly | Partial | source-verified |
| 09 Settled and durable | Pass | source-verified |
| 10 Repeatable and economical | Narrow pass | committed-artifact |

## Coverage caveats

- Source-only: no tests, lint, typecheck, lat check, full checks, or providers executed.
- Dynamic ids come from persisted state; no ids invented.
- A deadline published but unread by settlement is reported as a gap.
- Prior `prompt_results/` audits are historical only.

## Files

- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md`
- `causal-chain-matrix.md`
- `findings-and-fixes.md`
- `verification.md`
