# Stage 2 — Plan and fees (v4)

**Still broken (F1/F6).** Because the opening is below threshold, `manureManagementAnnualFeeCents`, the initial/construction fees and anniversary logic are never engaged (`engine/manure-management.ts:104-166`). The status still reports `annualUpdateEnforcement: 'unconfigured'` (`:152`) and `constructionPermitEnforcement: 'unconfigured'` (`:165`); the calibrated cadence helpers are echoed as constants rather than computed from stored last-update years.

**Fix.** Raise opening design capacity above 500 AU (or lower the threshold / add a facility-registration tool), then compute live due flags from records and block annual updates until samples/P-Index are current. Source-verified, runtime not re-probed.
