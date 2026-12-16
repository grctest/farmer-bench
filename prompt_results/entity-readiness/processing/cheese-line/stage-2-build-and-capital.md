# Stage 2: Build and capital

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `build_processing_line` in the value-added tool group | `src/farmbench/tools/registry/value-added-processing.ts` |
| Reachable | Cash ≥ 9,000,000c, fewer than six lines, kind not already installed | `value-added-processing.ts:739-760` |
| Executed | Posts capital and appends a NAV-bearing structure | `:739-790` |
| Effective | `ALREADY_INSTALLED` before the ledger posting; cap at six | `:752` |
| Observable | Returns the installed line/structure | same |
| Settled | One capital ledger entry, shell values from state | same |
| Repeatable | Repeat build refused | same |

## Trace and notes

- The build refuses a repeat kind before posting, so a failed build leaves cash and structures unchanged.
- The line is a structure for NAV, so the capital is not double-counted as both cash and asset.

Findings: none.
