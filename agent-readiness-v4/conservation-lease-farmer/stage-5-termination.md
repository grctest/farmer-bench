# Stage 5 — Termination and clawback (v4)

**Works now.** `terminate_land_enterprise` (`src/farmbench/tools/registry/land-enterprises.ts:48-69`) calls `terminateLandEnterprise` (`src/farmbench/engine/land-enterprises.ts:262-325`), which computes `annualPaymentCents * EARLY_EXIT_CLAWBACK_SHARE` (0.2 at `:60`), checks funds, posts a balanced debit to the enterprise account and credit to cash (`:280-296`), frees the `enterpriseUse` flag (`:298-307`) and returns `amountCents: -clawbackCents`. Expired terms are rejected (`:270-272`), so no clawback is charged after the term ends. The published share is now also engine-readable through `publishedLandEnterpriseBands()` (`:36-54`) — CL-01 helper.

**Still-open.** The clawback share is not yet returned in the tool's success/failure `data` for preview; that is the CL-01 wiring residual. Source-verified, runtime not re-probed.

**Fix.** Add `data.clawbackCents` preview in the registry handler; see `findings-and-fixes.md#CL-01`.
