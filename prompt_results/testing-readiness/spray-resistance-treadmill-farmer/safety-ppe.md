# Safety and PPE

PPE and certification now influence realised exposure through the dispatcher and Night hazard passes; no new free-injury path was found.

- **S** `src/farmbench/runner/dispatcher.ts#invokeTool` calls `ownerExposureForTool(...)` and `src/farmbench/engine/owner-exposure.ts#resolveOwnerExposure` on every successful non-dry-run call (`:1488–1497`); `OWNER_CAPABILITY_TOOLS` is the shared seam. `src/farmbench/engine/safety.ts#certifiedRateMultiplier`, `#evaluateWorkSafety`, `#recordSafetyIncident` and `src/farmbench/engine/safety-system.ts#heatInjuryFactor` (`:73`) supply the hazard math. **STALE:** `buyPPE`/`ppeHazardFactor`/`heatInjuryFactor` are absent from `engine/safety.ts` as named in the prompt — the live symbols are `labour-compliance.ts#buyPPE`/`#ppeHazardFactor` (`:168`) and `engine/safety-system.ts#heatInjuryFactor`.
- **S** `ppeHazardFactor` is applied by `src/farmbench/engine/labor-system.ts:360` and `src/farmbench/engine/machinery-system.ts:368`; `#buyPPE` is in `labour-compliance.ts`, with the tool in `tools/registry/compliance.ts`. `resolveOwnerExposure` is also called from `tools/registry/operations.ts:656` and `tools/registry/labor.ts:1347`.
- **S** `lat.md/environmental-systems.md#Worker safety` documents PPE/certification; no hazard constant was changed here.
- **R** no injury-roll comparison probe was run in this pass; the wiring is source-verified, not a measured injury delta.

Verdict: the "PPE has no effect on realised injury" defect is stale for this tree; the prompt's cited `safety.ts` symbol names are themselves stale and are recorded as a finding (SR-4, Low: update citations/docs).
