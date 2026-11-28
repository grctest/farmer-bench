# Stage 2 — Contracting

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `sign_specialty_contract`, `file_specialty_document`, `get_specialty_terms` resolve once; `sign_marketing_contract` remains a separate forward family. | src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries | source-verified | Pass |
| Reachable | Contracting requires catalogue programme id and delivery slot/day validation. | src/farmbench/engine/specialty-contracts.ts | source-verified | Pass |
| Executed | `sign_specialty_contract` writes a signed contract and schedule; duplicate programme returns the existing id (V25-06 fixed). | src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries | source-verified | Pass |
| Effective | `file_specialty_document` accepts only published document ids; forward contract does not substitute for identity gates. | src/farmbench/engine/specialty-contracts.ts#stewardshipAudit | source-verified | Pass |
| Observable / recoverable | Missing-document recovery names the required file tool. | src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries | source-verified | Pass |
| Settled / durable | Contracts persisted under `state.extendedSystems.signedSpecialtyContracts`; validated at commit. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second contract structurally available; profitability not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional.

## Findings touching this stage

None in current source.
