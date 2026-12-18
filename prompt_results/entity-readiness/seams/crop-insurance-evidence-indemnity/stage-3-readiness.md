# Stage 3: Readiness

Verdict: **Partial** · Evidence class: **source-verified** (static; no runtime probe)

Claim: `cropClaimReadiness` decides whether an indemnity may be considered, with a specific denial when evidence is missing.

## Evidence matrix

| Gate | Status | Evidence / exact symbol | Class |
|---|---|---|---|
| Exposed | Pass | `report_crop_loss` returns `ready`/`readiness` (`tools/registry/insurance.ts:637-641,678-679`); `get_insurance_status` exposes claim fields and hold state (`tools/registry/observe.ts:1200-1210`) | source-verified |
| Reachable | Pass | A reported, timely, documented, hold-cleared claim reaches `ready`; duplicate report refused with `ALREADY_FILED` (`registry/insurance.ts:484-495`) | source-verified |
| Executed | **Partial** | Documents are filed under state-bound keys (stage 2), **but no work order binds the required adjuster inspection**: the "inspection" is only a day stamp `adjusterHoldUntilDay` (`insurance-engine.ts:1110`) with a standing-neutral service descriptor (`:71-94`). F-05 | source-verified |
| Effective | Pass | `cropClaimReadiness` enumerates `no_claim`/`late_notice`/`missing_documents`/`adjuster_hold`/`ready` (`insurance-engine.ts:1116-1159`); Night applies it at `insurance-night.ts:359-388` before any posting | source-verified |
| Observable | Pass | Denial notices carry reasons: `INSURANCE_CLAIM_BLOCKED` (`:381-383`), `INSURANCE_COVERAGE_VOID` (`:352`), authoritative `INSURANCE_CLAIM_DENIED` (`insurance-engine.ts:883-895`); appeal tool discloses policy text and recorded denial (`registry/insurance.ts:962-1006`) | source-verified |
| Recoverable | Pass | A denied claim is appealable within the 60-day window (`insuranceAppealDecision`, `insurance-engine.ts:803-853`); `claimDocumentsFiledForCrop` is the evidence gate for an accepted appeal (`registry/insurance.ts:1017-1021`) | source-verified |
| Ledger effect | Pass (none at check) | Readiness checks write notices only; cash posting is stage 4 | source-verified |

## Complete trace

| Element | Current reality | Exact source symbol | Class |
|---|---|---|---|
| Public tool | `report_crop_loss`; `appeal_insurance_denial`; `get_insurance_status` | `tools/registry/insurance.ts:415,944`; `tools/registry/observe.ts:1192` | source-verified |
| Handler | `report_crop_loss.invoke` records the claim then reports readiness; `cropClaimReadiness` is pure | `tools/registry/insurance.ts:618-682`; `engine/insurance-engine.ts:1133-1159` | source-verified |
| Mutation | Policy claim fields (`claimYearIndex`, `claimLossDay`, `claimReportedDay`, `claimNoticeMet`, `adjusterHoldUntilDay`, `claimDocumentsComplete`) via `reportCropLossNotice`; denial notices at Night | `engine/insurance-engine.ts:1068-1114`; `engine/finance/insurance-night.ts:336-386` | source-verified |
| Night caller | `insuranceSettlementNight` calls `cropClaimReadiness` with a fresh `claimDocumentsFiledForCrop`; wired at `finance-system.ts:164` | `engine/finance/insurance-night.ts:359-364` | source-verified |
| Observation | `ready`/`readiness` in tool data; claim-denial/blocked/void notices; `holdActive`/`holdCleared` read | `tools/registry/insurance.ts:678-679`; `engine/finance/insurance-night.ts:371-385`; `tools/registry/observe.ts:1200-1210` | source-verified |
| Ledger effect | None until payment | — | source-verified |

## Notes

- The `adjuster_hold` reason is reached only while `day < adjusterHoldUntilDay`; `CROP_ADJUSTER_HOLD_DAYS = 7` (`insurance-engine.ts:1006`) and the hold is `reportedDay + 7` (`:1110`). There is no work-order creation, scheduler order or inspection chore associated with a crop claim; the reviewed artifact is the persisted document set plus a temporal hold. This is recorded as **F-05 (Low)** and is the reason this stage is Partial rather than Fully functional.
- Denial notices are emitted during interactive phases (via the report tool's `INSURANCE_CLAIM_LATE` and Night's blocked/void notices), so an agent can appeal before day 365; `findInsuranceClaimDenial` resolves the authoritative denial from state, not from a caller claim id (`insurance-engine.ts:941-988`).
- Findings touching this stage: F-05 (Low), F-06 (Low). No Critical/High finding at this stage.
