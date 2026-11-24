# Stage 6 — Failure modes (hands-off delegation, v4)

Both formerly documented-vs-missing failure paths are now implemented.

**Works (FIXED HD-5).** `OWNER_CAPABILITY_TOOLS` (`src/farmbench/engine/owner-exposure.ts:137-143`) maps `bin_entry`, `spray_field`, `harvest_field` and `manage_livestock` to capabilities; `requiredOwnerCapability` (`:164-166`) is consumed in `src/farmbench/runner/dispatcher.ts:1041-1074`, which rejects a blocked tool with `OWNER_CAPABILITY_BLOCKED`, `capability`, `alternatives` (`assign_task`, `delegate_work_order` when crew exist), `expectedRecoveryDay` and a `blocked` payload. The priced cover path (`urgencyPremiumCents: 5000` on `hire_worker`) remains live.

**Works (unchanged).** Critical unreviewed work still fails closed at Night under a high review floor; auto-verification under a zero floor no longer earns a perfect conduct score (HD-1 FIXED).
