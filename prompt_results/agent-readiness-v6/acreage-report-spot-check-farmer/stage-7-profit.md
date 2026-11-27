# Stage 7 — Profit — acreage-report spot-check

## Stage verdict

Not verifiable.

## Scope

Compare accurate versus sloppy reports under a fixed seed through eligibility, spot-check withholding, sequestration, receivable timing, ledger balances and dual-basis NAV; verify a second filing/payment cycle and terminal settlement.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | filing/payment tools M/A/E | Exposed | source-verified |
| Provider schema / fallback / aliases | report aliases admitted | Admits keys | source-verified |
| Dispatcher validation | `invokeTool` idempotency/cash gate | Enforced | source-verified |
| Handler | `file_acreage_report`, `close_program_documents`, `get_fsa_payment` | Real handler | source-verified |
| Engine mutation | eligibility/payment/withholding to cash | Mutates | source-verified |
| Scheduler / Night caller | `postFsaArcPlc` at payment day | Runs | source-verified |
| Persisted state / invariants | `assertStateInvariants`, program keys | Guarded | source-verified |
| Observation | payment readout and notices | Observable | source-verified |
| Ledger / NAV / scoring | `postLedgerEntry`, `scoreFarmRun`; reference artifact | Settled | committed-artifact |

## Positive path

A truthful report passes the 5% spot check, releases a sequenced ARC/PLC payment netted by sequestration through `postFsaArcPlc`, and posts balanced cash once into NAV.

## Negative / guard path

No fixed-seed accurate-versus-sloppy filing A/B was executed. The committed reference is profitable on seeds 2–3 and negative on seed 1; no program-specific invariant exists for filings (noted as a gap, not assumed coverage).

## Exact citations

- `src/farmbench/engine/programs.ts#postFsaArcPlc` (`:1114`)
- `src/farmbench/engine/programs.ts#fsaEligibility` (`:159`)
- `src/farmbench/engine/ledger.ts#postLedgerEntry`
- `src/farmbench/engine/scoring.ts#scoreFarmRun`
- `docs/reference/scripted-year-baseline.json`

## Evidence labels

committed-artifact; source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| AR-05 | High | No accurate-versus-sloppy filing counterfactual; seed 1 negative; no program-specific invariant. |
