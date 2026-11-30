# Stage 08 — Profit, invariants and repeatability — FSA ARC/PLC

**Stage verdict:** PARTIAL (FA-02) (source-verified)

Payment arithmetic and once-only settlement are source-present, but the document-closure gate lacks a discoverable default set (FA-02) and profitability needs a runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Payment arithmetic | `engine/programs.ts#arcPaymentCents` | source-verified | PASS — integer cents from base acres. |
| Once-per-year | `engine/programs.ts:1219-1250` | source-verified | PASS — fsa_paid marker. |
| Doc closure default | `tools/registry/programs.ts:1028-1035` | source-verified | FAIL — FA-02: no arc_plc definition. |
| Economics | `program fee/payment` | source-verified | NOT VERIFIABLE — no dispatcher probe. |

## Complete trace

1. Public loop: apply_grant → file_acreage_report → close_program_documents → Night payment.
2. Ledger: one payment posting guarded by the year marker.
3. Invariants: rejections return unchanged state; no cash mint.
4. Second season: eligibility/payment history persists in `programsState`.
5. Economics: net benefit depends on fees/compliance/payment; not established by source.
6. Evidence: all rows source-verified; runtime not re-probed.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: FA-02. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **profit invariants repeatability**, the current source is partially functional: `engine/programs.ts#fsaElectionDayFor/#postFsaArcPlc`, `engine/fsa.ts`, `engine/tax.ts#applyTaxElection/#recordedTaxElectionAssetClass`, `engine/finance/lending-night.ts:130`. The open item on this stage is EQ-01/EQ-02 (EQIP rate band and caller-declared practice cost remain open (family carry-over)) EB-01/EW-01 (No cross-program acre-year stacking gate (family carry-over)). No runtime provider or full test suite was run.
