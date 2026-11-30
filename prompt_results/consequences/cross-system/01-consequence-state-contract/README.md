# Consequence audit — consequence state contract

Scope: whether a farm failure is represented by persisted, stamped, replay-stable state rather than a transient flag, notice, or advisory projection. Covers cause identity, severity, progression, spread, persistence, recovery, valuation, settlement, observability, and integrity as one cross-system contract.

## Overall verdict

**Partially functional** — source-verified. The contract core is implemented: persisted cause/severity/clock/stamp fields exist with live writers and live readers at settlement, observation, and sale gates. Gaps are bounded: advisory projections can read as production truth, and per-outlet buyer parity needs per-path proof.

## Technical-support result

Supported. State assembly, boundary validation, canonical hashing, idempotency keys, caller-attestation discard, and shared sale/food-safety gates are wired in current source.

## Economic result

Separate. Support cost (treatment, drying, repair, disposal) posts through the ledger; viability of any run is a separate economic question and is not claimed here.

## Run identity

Seeds 1, 2, 3. Ruleset standard. Observability full. Livestock detail herd. Perturbation baseline. Difficulty standard. Stance pragmatist. Horizon 365 days; 730 days for carryover assertions. Realism_v1 only where zone/grid seams matter. Runtime was NOT re-probed; no fixed-seed dispatcher probe was authorized.

## Evidence classes used

- **source-verified**: symbol exists in current source and a live caller/reader was traced.
- **committed-artifact**: persisted snapshot/hash path confirmed in source.
- **historical**: prior audit text or catalog claim, not current proof.
- **runtime-probed**: none in this audit (no probe authorized).

## Gate summary

| Gate | Verdict | Evidence class |
|---|---|---|
| 01 Triggerable and reachable | Pass | source-verified |
| 02 Immediate and stateful | Pass | source-verified |
| 03 Progressive and bounded | Pass | source-verified |
| 04 Propagating | Pass | source-verified |
| 05 Persistent | Pass | source-verified |
| 06 Observable and actionable | Partial | source-verified |
| 07 Recoverable at real cost | Pass | source-verified |
| 08 Valued and refused correctly | Partial | source-verified |
| 09 Settled and durable | Pass | source-verified |
| 10 Repeatable and economical | Narrow pass | committed-artifact |

## Coverage caveats

- Source-only: no test, lint, typecheck, lat check, full-check, or provider execution was performed.
- Dynamic ids come from persisted state; no ids are invented.
- A helper without a caller, or a notice without a state mutation, is recorded as a gap, not a consequence.
- Prior `prompt_results/` audits are historical only.

## Files

- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md`
- `causal-chain-matrix.md`
- `findings-and-fixes.md`
- `verification.md`
