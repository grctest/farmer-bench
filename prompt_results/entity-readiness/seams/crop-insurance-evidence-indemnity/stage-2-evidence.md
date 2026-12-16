# Stage 2: Evidence

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `file_acreage_report` and program-document filing write persisted keys | `src/farmbench/tools/registry/finance.ts:1923`; `PROGRAM_DOC_FILED_PREFIX` |
| Reachable | Current-year report and a proof-of-loss document for the crop | `insurance-engine.ts:1044-1060` |
| Executed | `claimDocumentsFiledForCrop` scans persisted applications | same |
| Effective | A hand-built flag cannot satisfy it: the function takes no caller documents | same |
| Observable | Readiness reason `missing_documents` | `insurance-engine.ts:1144-1146` |
| Settled | No cash | same |
| Repeatable | Year and crop scoped | `:1049-1058` |

## Trace and notes

- The document authority is the persisted `program_doc:` application plus the filed acreage report, mirroring FSA document closure.
- The policy also stores `claimDocumentsComplete` from the report tool (stage 3), which is a second, weaker input.

Findings: none.
