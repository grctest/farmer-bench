# Stage 4 — Certified sale (v4)

**Works.** `resolveCertificationSale` is on the live `sell_spot`/direct paths (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:275`, `market-channels.ts:543`, `src/farmbench/tools/livestock/registry-livestock-sales.ts:439`) and now gates the premium on records deterministically via `certificationPremiumPct(...,{requireRecords:true})` (`src/farmbench/engine/certifications.ts:464-470`). Fraud is still caught probabilistically through `certificationAuditFires` (`:480`), but incomplete records no longer earn the premium by default.

**Residual.** The sale result forwards `certificationFraudCaught` and the premium but not `recordsIncompleteApplicationIds`/`suspendedApplicationIds` (`markets-tool-sell-spot.ts:623`, `market-channels.ts:660`), so the agent cannot distinguish "no certification" from "records incomplete".

**Fix.** Forward both id arrays in the sale result data. Source-verified, runtime not re-probed.
