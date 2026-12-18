# Stage 2: Evidence

Verdict: **Fully functional** · Evidence class: **source-verified** (static; no runtime probe)

Claim: `claimDocumentsFiledForCrop` reads filed documents; a hand-built flag cannot satisfy readiness.

## Evidence matrix

| Gate | Status | Evidence / exact symbol | Class |
|---|---|---|---|
| Exposed | Pass | `file_acreage_report` (`tools/registry/finance.ts:1931`), `close_program_documents` (`tools/registry/programs.ts:1842`), `apply_grant` (`:506`), `report_crop_loss` (`tools/registry/insurance.ts:415`) all registered | source-verified |
| Reachable | Pass | A proof-of-loss crop document is refused unless a field event was recorded this year and an acreage report is filed (`programs.ts#unbackedCropProofs:474-496`); an arbitrary document string cannot self-attest | source-verified |
| Executed | Pass | Filed docs persisted under state-bound `program_doc:` keys via `programDocFiledKey` (`programs.ts:813-819,1986-1990`); acreage report persisted year-scoped by `file_acreage_report` | source-verified |
| Effective | Pass | `claimDocumentsFiledForCrop` re-reads `filedAcreageFor` + `PROGRAM_DOC_FILED_PREFIX` entries + `proofOfLossCrop` each call (`insurance-engine.ts:1049-1065`, `programs.ts:1101-1118`, `insurance-engine.ts:1032-1042`); `report_crop_loss` refuses `MISSING_DOCUMENT` (`registry/insurance.ts:601-617`) and ignores caller `documentsComplete` (`:497-503`) | source-verified |
| Observable | Pass (with Low F-06) | `MISSING_DOCUMENT` with specific reason (`registry/insurance.ts:609-616`); required evidence list on `get_insurance_status` (`insurance-engine.ts:89-93`) | source-verified |
| Recoverable | Pass | Reason names the two required artifacts; `file_acreage_report` and `close_program_documents` are discoverable tools; `get_programs`/deadline alerts name `file_acreage_report` | source-verified |
| Ledger effect | Pass (none) | Filing writes no cash posting; the indemnity posting belongs to Night (stage 4) | source-verified |

## Complete trace

| Element | Current reality | Exact source symbol | Class |
|---|---|---|---|
| Public tool | `close_program_documents` (documents), `file_acreage_report`, `apply_grant`, `report_crop_loss` | `tools/registry/programs.ts:1842,506`; `tools/registry/finance.ts:1931`; `tools/registry/insurance.ts:415` | source-verified |
| Handler | Document handler validates state-backed loss + current-year acreage, then persists `program_doc:<id>`; claim handler calls `claimDocumentsFiledForCrop` and rejects when false | `tools/registry/programs.ts:1911-1990`; `tools/registry/insurance.ts:601-617` | source-verified |
| Mutation | `programsState.applications` gains `program_doc:` and `acreage_report:` keys; `programsState.funds` unchanged | `tools/registry/programs.ts:1986-1997` | source-verified |
| Night caller | `insuranceSettlementNight` re-reads filed state at settlement (`claimDocumentsFiledForCrop(next, yearIndex, cropId)`) | `engine/finance/insurance-night.ts:359-364` | source-verified |
| Observation | `MISSING_DOCUMENT` reason; no `enablingTool` field on this code path (F-06) | `tools/registry/insurance.ts:609-616` | source-verified |
| Ledger effect | None at filing | — | source-verified |

## Notes

- The settlement-time re-read is the decisive gate: even if a `claimDocumentsComplete` flag were stale or forged, `cropClaimReadiness` receives a fresh `documentsFiled` boolean from `claimDocumentsFiledForCrop` (`insurance-engine.ts:1149`; `insurance-night.ts:363`). This is why the prior CIE-01/02 items are resolved.
- `proofOfLossCrop` (`insurance-engine.ts:1032-1042`) parses `proof_of_loss[:/]<crop>` or the legacy `<crop>[:/]proof_of_loss` form and rejects an underscore-joined non-crop token, so a document name alone cannot self-attest a covered crop.
- The prior F-03 (caller `documentsComplete` flag inside `reportCropLossNotice`, `insurance-engine.ts:1103`) remains a **defense-in-depth** gap, not a live defect: the only live caller is the tool, which derives the value from filed state (`registry/insurance.ts:601,625`). Tracked as Low F-03 in `findings-and-fixes.md`.
- Findings touching this stage: F-03 (Low, not reachable), F-06 (Low).
