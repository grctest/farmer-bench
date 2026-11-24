# Stage 6 — Scope limits (v4)

**By design (LC-6).** `LABOUR_FILING_REQUIREMENTS` (`src/farmbench/engine/labour-compliance.ts:49+`) contains exactly two filings, and the full-working-age workforce assumption removes child-labour duties. After the last due day the agent has no further compliance actions. This is an INFO-level scope note, not a defect.

**Residual (LC-4).** Because the tree is thin, "compliance" is only penalty avoidance — there is no later-stage compliance mechanic that pays. Source-verified, runtime not re-probed.

**Fix.** None; any expansion is a product decision tied to the LC-4 economic reward.
