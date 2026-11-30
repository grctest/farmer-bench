# Stage 07 — Observation and alerts — FSA ARC/PLC

**Stage verdict:** PARTIAL (FA-01, FA-03) (source-verified)

`get_programs` discloses deadlines and enabling tools but reports eligibility from the current day (FA-01) and carries a stale signup flag (FA-03).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Deadline disclosure | `tools/registry/observe.ts:1313-1339` | source-verified | PASS — enabling tools named. |
| Eligibility day source | `tools/registry/observe.ts:1292-1294` | source-verified | FAIL — FA-01: uses state.clock.day. |
| Signup flag | `engine/fsa.ts:42-43,109` | source-verified | FAIL — FA-03: stale field/comment. |
| Payment readout | `engine/fsa.ts#fsaPaymentReadout:58+` | source-verified | PASS — mirrors settlement. |

## Complete trace

1. Public tool: `get_programs` (read-only, phase `*`).
2. Handler derives fsaPrograms rows from election crops and current state.
3. Engine: `fsaEligibility` called with current day rather than recorded election day (FA-01).
4. Observation: deadlines list election/report/payment with enabling tools.
5. Recovery: `apply_grant`, `file_acreage_report`, `close_program_documents` are named.
6. Persistence: read-only; no cash impact.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: FA-01, FA-03. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **observation alerts**, the current source is partially functional: `engine/programs.ts#fsaElectionDayFor/#postFsaArcPlc`, `engine/fsa.ts`, `engine/tax.ts#applyTaxElection/#recordedTaxElectionAssetClass`, `engine/finance/lending-night.ts:130`. The open item on this stage is EQ-01/EQ-02 (EQIP rate band and caller-declared practice cost remain open (family carry-over)) EB-01/EW-01 (No cross-program acre-year stacking gate (family carry-over)). No runtime provider or full test suite was run.
