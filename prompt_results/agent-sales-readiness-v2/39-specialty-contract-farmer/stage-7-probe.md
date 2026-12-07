# Stage 7 - Probe

Sell with missing documents and forged marks under a fixed seed; confirm rejection names the enabling tool.

## Evidence matrix

| Case | Expected from source | Evidence | Class |
|---|---|---|---|
| Missing documents **with** contract id | `MISSING_DOCUMENT`, `enablingTool: file_specialty_document` | `markets-specialty.ts:1019-1035` | source-verified |
| Forged caller variety/grade/isolation/cleanout/off-type | ignored, echoed in `ignoredArgs` | `:1358-1372` | source-verified |
| Forged caller premium | ignored | `:1358-1372` | source-verified |
| Missing documents **without** contract id | **not rejected** - premium can settle | `:1001-1043` vs `:1076-1082`, F39-01 | source-verified |
| Runtime result under `--seed 1` | not executed | - | not re-probed |

## Trace

Source-derived probe expectations:

1. With `contractId` and a missing document, settlement returns before any price or inventory change and names `file_specialty_document`.
2. Forged marks never change the derived identity, but they are echoed, so an agent can see they were ignored.
3. Without `contractId`, a sampled-identity lot bypasses the document check entirely.

## Result

Partial. The rejection path works for the contracted case and names the enabling tool; the uncontracted case is the High finding. The probe itself was **not run**.
