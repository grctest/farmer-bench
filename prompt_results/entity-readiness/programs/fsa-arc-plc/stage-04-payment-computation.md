# Stage 04 — Payment computation — FSA ARC/PLC

**Stage verdict:** PASS (source-verified)

`arcPaymentCents` derives integer-cent payment from persisted base acres with published factors; no caller can supply an amount.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| ARC/PLC factors | `engine/programs.ts#arcPaymentCents:53+` | source-verified | PASS — 85% base acres, 86% guarantee, 10% cap. |
| Integer cents | `engine/programs.ts#arcPaymentCents` | source-verified | PASS — rounded integer output. |
| Caller payment arg | `tools/registry/programs.ts` | source-verified | PASS — no amount argument accepted. |
| Withholding gates | `engine/programs.ts:1262-1300` | source-verified | PASS — spot check + doc closure. |

## Complete trace

1. Public tool: no caller-supplied payment path; `apply_grant` only records election/acres.
2. Engine: payment computed from calibrated reference/spot prices and persisted base acres.
3. Night: `postFsaArcPlc` withholds on spot-check failure (`ACREAGE_SPOT_CHECK_FAILED`) or unclosed docs.
4. Observation: `fsaPaymentReadout` mirrors the settlement arithmetic.
5. Ledger: payment posts as a receivable/cash entry once.
6. Invariants: no caller assertion sets the amount.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: none. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **payment computation**, the current source is partially functional: `engine/programs.ts#fsaElectionDayFor/#postFsaArcPlc`, `engine/fsa.ts`, `engine/tax.ts#applyTaxElection/#recordedTaxElectionAssetClass`, `engine/finance/lending-night.ts:130`. The open item on this stage is EQ-01/EQ-02 (EQIP rate band and caller-declared practice cost remain open (family carry-over)) EB-01/EW-01 (No cross-program acre-year stacking gate (family carry-over)). No runtime provider or full test suite was run.
