# Stage 13: Failure modes and recovery — `flower_cutter`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

Guards fail specifically and non-destructively; the combine-substitute and out-of-scope guards are source-verified present.
## Gate classification

| Gate | Result | Evidence class | Basis |
|---|---|---|---|
| Exposed | pass | source-verified | See trace/evidence matrix. |
| Reachable | pass | source-verified | See trace/evidence matrix. |
| Executed | pass | source-verified | See trace/evidence matrix. |
| Effective | pass | source-verified | See trace/evidence matrix. |
| Observable and recoverable | pass | source-verified | See trace/evidence matrix. |
| Settled and durable | pass | source-verified | See trace/evidence matrix. |
| Repeatable and economical | pass | source-verified | See trace/evidence matrix. |

**Stage findings:** none.
## Complete trace

| Dimension | Current-source detail |
|---|---|
| Guards forced | 7-day lead not cleared, out-of-scope crop, combine substitute, mud, frost, rain on bloom, full cooler, missing crew, dry tank, grounded machine, overdue service, cold start, rejected quote/sale. |
| Rejections | `IMPLEMENT_INCOMPATIBLE`, `LEAD_TIME_EXCEEDS_HORIZON`, `SALE_REQUIRES_LIEN_RELEASE`, crew-queue and fuel/grounding codes with `enablingTool`. |
| Invariants | `assertStateInvariants` holds across every rejection/retry; no cash mint, duplicate asset or half-applied cut. |
| Evidence class | source-verified |
## Evidence matrix

| Claim | Evidence class | Source symbol / artifact | Result |
|---|---|---|---|
| Combine substitute refused | source-verified | machine-capability.ts:658-676 | present |
| Out-of-scope crop refused | source-verified | machine-capability.ts:677-694 | present |
| No-crew / full-cooler queue | source-verified | registry-work-order-harvest.ts; storage-logistics.ts | present |
| All rejections non-destructive | source-verified | engine/state/invariants.ts#assertStateInvariants | present |
## Stage verdict

**Functionally supported in source** — technical support and economics reported separately; source-only audit makes no runtime-success claim.
