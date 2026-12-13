# Stage 2 - Purchase and scale gate

**Verdict: Fully functional at the engine; one provider-schema defect (RM-M4).**

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Exposed | Pass | source-verified | `buy_automation`, domain `operations`, phase `M/A/E`, no availability predicate (`src/farmbench/tools/registry/operations.ts:673-715`) |
| `SCALE_NOT_MET` | Pass | source-verified | `src/farmbench/engine/automation-assets.ts#buyAutomationAsset` (172-174) |
| `RECORD_CAP_EXCEEDED` | Pass | source-verified | 175-177 |
| `INSUFFICIENT_FUNDS` | Pass | source-verified | 178-180 |
| Id minting | Pass | source-verified | `AUTO-ASSET-<n>` via `nextSequenceAfter` (181-193) |
| Single posting | Pass | source-verified | equipment debit / cash credit once (194-210); cash re-read (214-217) |
| Generator install | N/A | source-verified | only for `generator_auto_transfer` (231-240) |
| Failed purchase posts nothing | Pass | source-verified | all rejections precede the ledger posting (156-180) |
| 40-head gate from real state | Pass | source-verified | `scaleForAsset` filters dairy-cow head, scoped by `linkedId` when given (118-140) |
| Duplicate | Pass | source-verified | `ALREADY_INSTALLED` (164-171) -> tool `PRECONDITION_FAILED` + reason + `get_automation_status` (operations.ts:699-713) |
| `linkedId` discoverable | **Fail** | source-verified | handler reads it (688) but `mutationToolArgKeys` drops it from the provider schema (registry.ts:347-368); see RM-M4 |

## Trace

The purchase is available from day 1 if the dairy-cow head and cash gates pass; no certification or prior asset is required. A failure returns the original state and the tool re-emits it with the specific code.
