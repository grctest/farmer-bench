# Stage 2 — Filings (v4)

**Works now.** `fileLabourFiling` (`src/farmbench/engine/labour-compliance.ts:137-221`) validates the id, enforces a once-per-year/`MAX_LABOUR_FILINGS` cap, prices lateness from `clock.day - requirement.dueDay` through `compliancePenaltyCents` with a cap (`:168-173`), and posts a balanced `fines`/`cash` line (`:174-193`). The tool is reachable through the public dispatcher with expressible args.

**Still-open (LC-3, LC-1).** The immediate lateness charge is only the first of two (LC-3), and the due day is not surfaced as a named deadline (LC-1). Source-verified, runtime not re-probed.

**Fix.** Disclose the follow-up charge and publish due days; see `findings-and-fixes.md#LC-3/#LC-1`.
