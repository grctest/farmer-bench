# Consequence audit — chain reaction and cross-entity propagation

Scope: how one local failure travels through shared people, equipment, water, soil, air, neighbours, storage, and finance into a snowballing farm-wide loss. Only persisted carriers with live readers count as coupling.

## Overall verdict

**Partially functional** — source-verified. The sick-animal, wet-grain, machine-window, water, drift, owner-capacity, and finance-absorption chains each have a verified persisted carrier and a live consumer. Gaps are bounded: feed-diversion, salvage, insurance, and collateral laundering paths need per-path proof.

## Technical-support result

Supported. Disease episodes, standstill/movement gates, one sale gate, wet-grain grading, shared capacity, and the burst-pipe gate are wired with live callers in current source.

## Economic result

Separate. Drying bills, repair costs, fines, standing-priced terms, and NAV absorption post through the ledger; viability is not claimed here.

## Run identity

Seeds 1, 2, 3. Ruleset standard. Observability full. Livestock detail herd. Perturbation baseline. Difficulty standard. Stance pragmatist. Horizon 365 days; 730 days for cascades maturing next season. Realism_v1 for per-pen, zone, or grid spread. Runtime was NOT re-probed; no fixed-seed dispatcher probe was authorized.

## Evidence classes used

- **source-verified**: carrier exists and a live reader at the target was traced.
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
| 06 Observable and actionable | Partial | source-verified |
| 07 Recoverable at real cost | Pass | source-verified |
| 08 Valued and refused correctly | Partial | source-verified |
| 09 Settled and durable | Pass | source-verified |
| 10 Repeatable and economical | Narrow pass | committed-artifact |

## Coverage caveats

- Source-only: no tests, lint, typecheck, lat check, full checks, or providers executed.
- Dynamic ids come from persisted state; co-occurring failures without a carrier reader are not counted as propagation.
- Prior `prompt_results/` audits are historical only.

## Files

- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md`
- `causal-chain-matrix.md`
- `findings-and-fixes.md`
- `verification.md`
