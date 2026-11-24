# Stage 6 — Stewardship (v4, seed 1)

**Works.** F-08 remains verified: saved trait seed defaults to unlicensed; planting/activating it returns `LICENSE_REQUIRED` and posts the 50,000c fine (`src/farmbench/tools/registry-work-order-planting.ts:403-419`, `src/farmbench/tools/registry-work-order-activation.ts:316-369`); `relicense_seed` clears the breach. These are post-v2 remediations still present in current source.

**Broken.** The saved-trait audit gate is not tied to the refuge/selection record of F-05, and the licence recovery path is explicit and functional — preserve it when implementing F-01 (do not let a real-inventory gate strand a licensable purchase). The `stewardshipAudit` helper in `src/farmbench/engine/specialty-contracts.ts` is a published helper; no observation surfaces an upcoming saved-seed audit deadline.

**Agent impact.** Stewardship is the one sub-loop with a real block and a real recovery path. Source-verified, runtime not re-probed; no post-v3 fix or regression found.
