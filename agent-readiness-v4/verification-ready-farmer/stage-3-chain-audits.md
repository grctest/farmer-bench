# Stage 3 — Chain audits (verification-ready, v4)

The missing public writer is fixed; chain rows are now writable through the dispatcher.

**Works (FIXED VRF-3).** `record_chain_audit` is registered in `src/farmbench/tools/registry/foundation.ts:149-156` with `chainId`, `dutyId`, `status`, `evidenceTool` and `note`, validated against `allDuties()`; the seed-1 probe confirmed the tool name is exposed. `get_chain_audit` (`foundation.ts:96`) reports the resulting rows, and `recordChainAudit` (`src/farmbench/engine/chain-audit.ts:85`) remains the engine writer used by livestock tools.

**Residual.** Payment still does not gate on chain-closure state, and the crop/dairy duties still require explicit agent writes (there is no auto-write from work-order completion) — this is the same live seam as VRF-4.
