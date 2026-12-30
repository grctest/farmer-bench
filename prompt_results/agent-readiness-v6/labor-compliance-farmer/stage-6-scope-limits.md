# Stage 6 — Scope limits

**Goal:** confirm the full-working-age assumption disables child-labour duties without hiding minimum-wage or guest-worker obligations, and that no caller can invent age-gated exemptions.

**Stage status: Fully functional** (source-verified).

## Trace

| Check | Result | Symbol / location | Class |
|---|---|---|---|
| Full-working-age assumption documented and implemented | yes — "Everyone on the farm is assumed to be of full working age, so there are no child-labour duties or age-gated work rules to model." | `src/farmbench/engine/labour-compliance.ts:15-18`; restated in the `file_labour_compliance` description (`tools/registry/compliance.ts:945-947`) | source-verified |
| Child-labour duties absent | yes — no child-labour id in `LABOUR_FILING_IDS` / `LABOUR_FILING_REQUIREMENTS`; no child-labour code path anywhere in `src/` (`grep -ri "child.labour\|age"` finds only this comment, the tool description and `minor` for injury severity) | `labour-compliance.ts:20-66` | source-verified |
| Minimum-wage obligation still present | yes — `minimum_wage_report`, due day 60, 1,500c/day, cap 45,000 | `labour-compliance.ts:53-60` | source-verified |
| Guest-worker obligation still present | yes — `guest_worker_plan`, due day 120, 2,000c/day, cap 50,000 | `labour-compliance.ts:61-68` | source-verified |
| Pesticide-applicator filing present | yes — due day 90, 2,000c/day, cap 60,000 | `labour-compliance.ts:69-76` | source-verified |
| No age field on workers | yes — `WorkerState` (`labor.ts:80-130`) has no age; there is no age-dependent gate in `workerAvailable`, `evaluateWorkSafety`, or dispatch | `labor.ts:80` | source-verified |
| No caller-supplied exemption | yes — `file_labour_compliance` reads only `filingId`; the engine uses `state.clock` for dates; `buy_ppe`/`pay_payroll` accept no age/exemption argument; the generated migration schema's unrelated keys are validated by no handler and cannot change state | `tools/registry/compliance.ts:941-1050`, `validateToolArgs` | source-verified |
| Obligations are not hidden by the assumption | yes — all three remain in `LABOUR_FILING_REQUIREMENTS`, in `get_labour_compliance_status`, in `namedDeadlines` (until filed), and in `complianceRequirements` (`labour:<filingId>` rows from `obligations`) | `observe-alerts.ts:1115-1132`, `compliance.ts:1070-1080` | source-verified |
| `prepare`/`provisional` flags do not change the obligation set | the pesticide row is labelled "provisional estimate/low" in its *name* only; it is still a priced requirement | `labour-compliance.ts:69-76` | source-verified |

## Scope guardrail application

- Home life, death and succession are out of scope and were not audited.
- Skill development, safety-culture management, hiring-market timing and marketing were touched only where a filing decision changes them (crop-work tool gates, injury roll, wage bill).
- No source/test/catalog/config/`lat.md` file was modified during this audit.

## Evidence matrix

| Check | Result | Class |
|---|---|---|
| No child-labour duty | pass | source-verified |
| No age-gated work rule | pass | source-verified |
| Minimum-wage and guest-worker obligations retained | pass | source-verified |
| No caller-invented age exemption | pass | source-verified |
| Runtime probe | not run | — |
