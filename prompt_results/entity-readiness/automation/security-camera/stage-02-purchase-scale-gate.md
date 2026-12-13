# Stage 2 - Purchase and scale gate

**Verdict: Fully functional at the engine; one provider-schema defect (SC-M4).**

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Exposed | Pass | source-verified | `buy_automation`, phase `M/A/E`, no availability gate (`tools/registry/operations.ts:673-715`) |
| Scale gate | Pass trivially | source-verified | `minScale: 0` (`automation-profiles.ts:168`); cannot fire at `automation-assets.ts:172-174` |
| `RECORD_CAP_EXCEEDED` | Pass | source-verified | 175-177 |
| `INSUFFICIENT_FUNDS` | Pass | source-verified | 178-180 |
| `AUTO-ASSET-<n>` | Pass | source-verified | 181-193; `core/ids.ts#nextSequenceAfter` (226-242) |
| Single posting | Pass | source-verified | 194-217 |
| `installGenerator` | N/A | source-verified | only `generator_auto_transfer` (231-240) |
| Failed purchase posts nothing | Pass | source-verified | all rejections precede the posting |
| Duplicate | Pass | source-verified | `ALREADY_INSTALLED` (164-171) -> `PRECONDITION_FAILED` + reason + tool (operations.ts:699-713) |
| `linkedId` discoverable | **Fail** | source-verified | read at `operations.ts:688`, filtered from the provider schema by `registry.ts#mutationToolArgKeys` (347-368) |
