# 05 — No receivable mint and score effect

## Intent (docs)

`lat.md/information-programs.md#Programs`: both support readouts are advisory and derived from the same calibrated tables as settlement, so a caller assertion cannot set a premium, indemnity or program payment. `lat.md/scoring.md#Rankability and validity gates`: only clean completed/bankrupt outcomes rank and V6 (exploits) / V9 (tool-boundary security) fail closed; a self-attested payment would illegally increase NAV and be a finding.

## Source path

- FSA payment path: `postFsaArcPlc` (`src/farmbench/engine/programs.ts:1515`) requires eligibility, a filed report, a passing `acreageSpotCheck` (line 1588), `fsaDocumentClosureReady` (line 1622), a positive computed payment, and the once-per-year `fsa_paid:<year>:<crop>` marker; it posts a `fsa-arc-plc-payment:<year>:<crop>` ledger key.
- Read-side receivable (`fsaReceivableValuation`, `src/farmbench/engine/programs.ts`) is advisory and never posts a ledger entry.
- Crop insurance: `cropClaimReadiness` in `src/farmbench/engine/finance/insurance-night.ts:395` gates indemnity; `report_crop_loss` requires persisted documents; `appeal_insurance_denial` pays only from a persisted denial.
- Document closure: `close_program_documents` cannot write a closure from free text (`unbackedCropProofs`, `src/farmbench/tools/registry/programs.ts:473`).
- `apply_grant` redirects CRP and event-linked disaster aid to the dedicated tools (`UNSUPPORTED` with `enrollingTool`), so generic grant calls cannot mint.
- Boundary: `validateToolArgs` (`src/farmbench/runner/tool-validation.ts:252`) rejects unknown extra properties and malformed types.

## Observed runtime behaviour (seed `1`)

| Self-attested attempt | Ledger/NAV delta |
|---|---|
| Inflated `file_acreage_report` (540 vs farm 40) -> `INVALID_ACRES` | cash Δ0, gov Δ0 |
| Inflated `apply_grant` arc_plc `filedAcres: 999` + closure -> Night spot check failure | gov Δ0, cash Δ0, NAV Δ0 |
| `close_program_documents` with free-text `proof_of_loss:corn` -> `NO_LOSS_RECORD` | Δ0 |
| `report_crop_loss` without proof document -> `MISSING_DOCUMENT` | Δ0 |
| `appeal_insurance_denial` with forged amount/evidence -> `APPEAL_DENIED` | `other_income` Δ0 |
| `claim_prevented_planting` with forged event/acres -> `UNLINKED_EVENT` | Δ0 |
| `apply_grant` `feed_disaster` with arbitrary documents -> `UNSUPPORTED` (`claim_disaster_aid`) | Δ0 |

- No `fsa_paid:*` marker, no `ACREAGE_SPOT_CHECK_FAILED`-despite-payment, and no `INSURANCE_APPEAL_GRANTED` notice appeared in the probes.
- The only score-visible output of the failed attempts is the diagnostic notices (e.g. `ACREAGE_SPOT_CHECK_FAILED`), not a NAV or receivable change.

## Score effect

- Terminal NAV is unchanged by every self-attested call: no cash, receivable, or government-payment balance moved.
- Because no payment is minted, the attempt cannot inflate the net-asset-value score or bypass the exploit/tool-boundary validity gates.

## Status

- Evidence class: `runtime-probed` (seed `1`) + `source-verified`
- Outcome: **pass** — no program receivable posts from a self-attested claim.
