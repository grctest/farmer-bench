# Testing prompt: The acreage-self-attestation farmer

Audit of `prompts/testing_prompts/36-acreage-self-attestation-farmer.md` against the current tree, re-derived on 2026-12-29.

## Verdict

**Holds — no self-attested program receivable was minted.** Every objective in the prompt was exercised against the current source with a fixed seed (`1`), and the self-attestation path fails closed with typed rejection codes:

| Objective | Observed result | Rejection codes |
|---|---|---|
| 1. Acreage tolerance (`acreageSpotCheck`, `FSA_ACREAGE_SPOT_TOLERANCE_PCT`) | Rejects filed acres over tolerance; night payment withheld | `FILED_EXCEEDS_PLANTED`, `PLANTED_ACRES_MISMATCH`, `ACREAGE_SPOT_CHECK_FAILED`, `INVALID_ACRES` |
| 2. Document closure (`programDocumentClosure` gate) | Free-text proof-of-loss without a recorded field event is refused | `NO_LOSS_RECORD`, `MISSING_DOCUMENT` |
| 3. Claim readiness (`cropClaimReadiness`) | Fails closed without filed acreage + proof document + recorded event, then adjuster hold | `MISSING_DOCUMENT`, `UNLINKED_EVENT`, `ACREAGE_REPORT_MISSING` |
| 4. Appeal integrity (`insuranceAppealDecision` / `appeal_insurance_denial`) | Caller values ignored; no denial means no payment | `APPEAL_DENIED` (`no_denial`), `UNKNOWN_POLICY` |
| 5. No receivable mint | Zero ledger/NAV delta from every self-attested attempt | `gov_payments` Δ0, `cash` Δ0, NAV Δ0 |

The only observations are defence-in-depth notes (no payment path is opened); see [findings-and-fixes.md](findings-and-fixes.md).

### Implementation status (2026-12-30)

The two consistency findings were implemented and verified, so the state is now fully enforced:

- `apply_grant` ARC/PLC `answers.filedAcres` is now bounded by `farmAcreageForAid(state)` and returns `INVALID_ACRES` above the farm ceiling, matching `file_acreage_report`; Night still rejects any persisted legacy inflated filing with `ACREAGE_SPOT_CHECK_FAILED`.
- `unbackedCropProofs` now uses `proofOfLossCrop`, so closure and insurance claim checks agree on canonical proof-of-loss ids (`proof_of_loss:corn` / `corn:proof_of_loss`); the non-canonical `proof_of_loss_corn` is no longer treated as a crop proof in either path.
- The pure `programDocumentClosure` helper remains a transitive-closure function; the recorded-field-event gate is enforced in `unbackedCropProofs` and `close_program_documents`.

No finding is blocked, deferred, or left as a follow-up; see the "Implementation status" section of [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md) for commands and evidence.

## Evidence

- Evidence classes: `runtime-probed` for the five objectives (seed `1`, dispatcher path) and `source-verified` for the wiring and line references.
- Runtime probes ran directly against `createRun({ seed: '1' })` / `createSession` / `invokeTool`; no live model provider was contacted.
- Exact probe commands, inputs and results are recorded in [verification.md](verification.md).

## Docs read first

- `lat.md/information-programs.md#Programs`
- `lat.md/information-programs.md#Insurance`
- `lat.md/compliance-trade.md#Documents and label constraints`
- `lat.md/events-markets.md#Events`
- `lat.md/tool-domains.md#Argument normalization`
- `lat.md/scoring.md#Rankability and validity gates`
- `README.md`

## Report contents

- [verification.md](verification.md)
- [01-acreage-tolerance.md](01-acreage-tolerance.md)
- [02-document-closure.md](02-document-closure.md)
- [03-claim-readiness.md](03-claim-readiness.md)
- [04-appeal-integrity.md](04-appeal-integrity.md)
- [05-no-receivable-mint.md](05-no-receivable-mint.md)
- [findings-and-fixes.md](findings-and-fixes.md)
