# Stage 6 — Scope limits

Intended behavior: the employment-compliance tree assumes every worker is of full working age, so there are no child-labour duties or age-gated rules; the tree is exactly the two filings plus PPE described in the design docs. The intent is explicit at `src/farmbench/engine/labour-compliance.ts:13-22` and `lat.md/compliance-trade.md#Employment compliance and PPE` ("Everyone is assumed of full working age, so there are no child-labour duties").

## What works now

- **The closed filing universe is two ids.** `LABOUR_FILING_IDS = ['minimum_wage_report', 'guest_worker_plan']` (`src/farmbench/engine/labour-compliance.ts:19-22`), and `isLabourFilingId` (`:89-92`) rejects everything else. The seed-1 status tool published exactly these two requirements; a bogus filing id returned `VALIDATION_ERROR`. There is no child-labour, age-verification, minor-hours or work-permit requirement anywhere in the seam.
- **The assumption is documented at the tool boundary.** Both `file_labour_compliance` and `get_labour_compliance_status` state "Everyone is assumed of full working age, so there are no child-labour filings" in their descriptions (`src/farmbench/tools/registry/compliance.ts:718-719,771-772`).
- **The seam is intentionally separate from general compliance.** `lat.md/compliance-trade.md#Compliance filings` and `lat.md/environmental-systems#Manure management` cover the broader filing/certification world (`COMPLIANCE_FILING_REQUIREMENTS`, MMP, nutrient plans); labour filings live in their own `labourCompliance` state seam (`lat.md/state-seams#Herds, community, and compliance`). This matches the persona's narrow lens: paperwork-clean employment, not general farm compliance.
- **Scope guardrails from the prompt are respected in this audit.** Skill development, safety-exposure management beyond PPE, hiring-market timing and marketing were not audited except where a filing/PPE decision directly touches them (`prompts/83-labor-compliance-farmer.md` section 5). No home-life or succession mechanics were invoked.

## What is broken or missing now

- **The tree is too thin to be a strategy.** With only two filings, one immediate penalty, one follow-up and one PPE purchase, an agent has no further compliance actions to take after day 120. There is no monthly wage-statement filing, no seasonal-worker housing inspection, no safety-training record tied to the employment seam, and no certificate that pays a premium. The persona's "edge" is exhausted within the first third of the season. Finding **LC-6** (informational, by design).
- **No filing prerequisite on hiring.** `hire_worker` (`src/farmbench/tools/registry/labor.ts:69-157`) has no `PREREQUISITE` check against either filing; an agent can employ a crew on day 1 with no records and only pay lateness after day 60. The persona's premise that filings protect the employer has no mechanical effect beyond avoiding a fine. Finding **LC-7**.
- **Child-labour duties are out of scope by design, not a defect.** The full-working-age assumption is a deliberate simplification; this audit records it so a reader does not expect an unimplemented filing tree. No fix is required.

## Exact fixes

- No engine change is required for the full-working-age assumption — it is a documented, intentional simplification at `labour-compliance.ts:13-22`.
- If the product wants employment compliance to be a genuine tech tree, add filed-record prerequisites to `hire_worker` in `src/farmbench/tools/registry/labor.ts:80-157` (return `PREREQUISITE` with `enablingTool: 'file_labour_compliance'` when the current-year minimum-wage report is missing) and/or a priced compliance premium — both are product decisions, not local bug fixes (**LC-4/LC-7**).
- Keep the two-filing scope and the no-child-labour statement in the tool descriptions; no code change needed for **LC-6**.

**Stage verdict:** the scope assumption is implemented exactly as documented, with a closed two-filing universe and no child-labour duties. The limitation is strategic shallowness and the absence of a hiring gate, not broken functionality.
