# Stage 2 - Purchase and scale gate

**Verdict: Fully functional at the engine; one provider-schema defect (AS-M3).**

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Exposed | Pass | source-verified | `buy_automation`, phase `M/A/E`, no availability predicate (`tools/registry/operations.ts:673-715`) |
| `SCALE_NOT_MET` < 60 head | Pass | source-verified | `src/farmbench/engine/automation-assets.ts#buyAutomationAsset` (172-174) |
| `RECORD_CAP_EXCEEDED` | Pass | source-verified | 175-177 |
| `INSUFFICIENT_FUNDS` | Pass | source-verified | 178-180 |
| `AUTO-ASSET-<n>` id | Pass | source-verified | 181-193; `core/ids.ts#nextSequenceAfter` (226-242) |
| Single equipment/cash posting | Pass | source-verified | 194-210; cash re-read 214-217 |
| `installGenerator` | N/A | source-verified | only `generator_auto_transfer` (231-240) |
| Failed purchase posts nothing | Pass | source-verified | every rejection precedes the posting |
| Duplicate refused | Pass | source-verified | `ALREADY_INSTALLED` (164-171) -> tool `PRECONDITION_FAILED` + enabling tool (operations.ts:699-713) |
| `linkedId` discoverable | **Fail** | source-verified | read at `operations.ts:688` but filtered from the provider schema by `registry.ts#mutationToolArgKeys` (347-368) |
