# Stage 1 — Orientation (v4)

**Question:** can the agent see filing requirements, deadlines and PPE stock before a penalty or injury lands?

**Works now.** `get_labour_compliance_status` (`src/farmbench/tools/registry/compliance.ts:858-870`) publishes `requirements` (with due days and penalty bands), `filings`, `ppe` and `ppeHazardFactor`. `buy_ppe` and `file_labour_compliance` have expressible fallback schemas (`filingId`/`filing_id`, `ppeId`/`ppe_id`, `quantity`).

**Still-open (LC-1).** The status carries no per-filing `daysUntil`/status, `get_safety_status` has no PPE field, and `namedDeadlines` (`src/farmbench/engine/observe-alerts.ts`) has no `labour_filing` entries. A seed-1 observation gives no `labour`/`ppe`/`filing` nudge. Source-verified, runtime not re-probed.

**Fix.** Publish labour filing deadlines in observation with `enablingTool:'file_labour_compliance'` and add PPE to `get_safety_status`; see `findings-and-fixes.md#LC-1`.
