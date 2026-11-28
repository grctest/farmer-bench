# Stage 6 — Compliance and acreage

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `file_acreage_report`, `apply_grant`, `close_program_documents`, `get_fsa_payment` resolve once in the programs/finance groups. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Program tools are gated by phase and filed-document prerequisites; no owned-land requirement exists for acreage filing. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | `acreageReportKey` derives the key from crop-year/crop/filed acres; spot checks run through `acreageSpotCheck`. | src/farmbench/engine/programs.ts#acreageReportKey / #acreageSpotCheck | source-verified | Pass |
| Effective | Eligibility and payment derive from filed acres and planted field history, not caller labels. | src/farmbench/engine/programs.ts#fsaEligibility | source-verified | Pass |
| Observable / recoverable | Payment timing and missed-file notices are published through observation. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Program receipts post once to cash/receivables; invariants validate applications at commit. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | A second crop-year filing is structurally available; persona economics not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional in current source; no compliance finding remains.

## Findings touching this stage

None in current source.
