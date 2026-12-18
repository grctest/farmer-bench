# Labour-compliance farmer — agent-readiness audit (v6)

**Persona.** A paperwork-clean employer whose edge is employment filings, PPE and payroll deadlines — not skill development, safety-culture management or trade. The question is whether this narrow compliance tech tree works end-to-end through the public tool surface over one 365-day season.

**Overall verdict: Partially functional.**

- **Technical support:** present but defective. The filing, PPE and payroll tools are uniquely registered, provider-visible, reachable in M/A/E (reads in `*`), dispatch through validation/idempotency, mutate persisted state, run on both hired-crew and owner-only Night passes, post balanced ledger entries, and are disclosed through status/deadline/alert tools. Five source-verified defects remain (one High, two Medium, two Low), the central one being the never-filed penalty path.
- **Economic result:** **not verifiable** from source alone. No fixed-seed dispatcher probe was authorized and no live model was invoked, so no runtime success or persona profitability is claimed. Source arithmetic does establish that the published penalty cap is not reached by a never-filed obligation and that the status tool can overstate the annual filing liability — i.e. the compliance-cost economics are wrong even before any run is measured. Generic reference profitability and seed-specific profitability do not establish this persona.

## Audit basis

- **Ruleset / opening / horizon:** standard ruleset, default opening scenario, 365-day horizon (4 phases/day, 1,460 ticks; `lat.md/lat.md`, `engine/clock.ts#initialClock/advancePhase`).
- **Seed:** the historical lead recorded seed `42`; it is recorded here only as a historical lead. No runtime probe was run, so no seed-dependent result is claimed.
- **Docs read:** all non-test Markdown files directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), root `README.md` and `CHANGELOG.md`; `plans/` and `deferred/` were not read.
- **Source trace:** `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants.
- **Not run:** `bun test`, the full check chain, `lat check`, any live model provider, and the optional fixed-seed public-dispatcher probe (no explicit operator authorization). **Runtime behaviour was not re-probed.**

## Evidence classes

| Class | Meaning |
|---|---|
| **source-verified** | Derived by direct reading of current `src/farmbench` / `lat.md` source; can establish a defect or an impossibility. |
| **committed-artifact** | A dated artifact in the tree; evidence of a past run, not proof of current behaviour. |
| **runtime-probed** | Would require an authorized fixed-seed dispatcher run; none in this audit. |
| **historical** | A prior report in git used as a lead only; cannot establish current status. |

## Stages

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Filings | Partially functional | [stage-2-filings.md](stage-2-filings.md) |
| 3 | Follow-ups | Partially functional | [stage-3-follow-ups.md](stage-3-follow-ups.md) |
| 4 | PPE | Partially functional | [stage-4-ppe.md](stage-4-ppe.md) |
| 5 | Payroll | Partially functional | [stage-5-payroll.md](stage-5-payroll.md) |
| 6 | Scope limits | Fully functional | [stage-6-scope-limits.md](stage-6-scope-limits.md) |
| 7 | Profit and repeatability | Partially functional (second cycle out of horizon) | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) |

## Findings

| Id | Rank | Finding | Current owner symbol |
|---|---|---|---|
| LC-1 (prompt F1) | **High** | A never-filed obligation is charged once on the first night past due and marker-frozen, so it never accrues to the published cap; a second authority (`payrollPenaltyNight`) prices the same miss at a different amount and is shadowed by the shared marker | `engine/labour-compliance.ts#advanceLabourComplianceNight`, `engine/finance/payroll-night.ts#payrollPenaltyNight` |
| LC-2 (prompt F2 class) | **Medium** | PPE quantity above one unit per employed hand is charged for but has no hazard effect | `engine/labour-compliance.ts#usablePPEQuantity`, `#buyPPE` |
| LC-3 (prompt F3 class) | **Medium** | Only the single strongest PPE line counts; lines do not compose and the status readout does not disclose the applied line | `engine/labour-compliance.ts#ppeHazardFactor`, `#ppeStatus` |
| LC-4 | **Low** | `followUpCents` is disclosed at filing but charged by a later Night, and the preview can overstate what is ever charged | `engine/labour-compliance.ts#fileLabourFiling`, `#labourFilingAnnualLiabilityCents` |
| LC-5 | **Low** | `pay_payroll` mirrors cash by hand beside the ledger posting instead of deriving it from the journal | `tools/registry/labor-payroll.ts#laborPayrollToolEntries` |

No Critical finding: no core-loop blocker, state-corruption path, harness crash or money mint was found on the persona's public path.

The prompt's still-open **F1** is re-confirmed at its current symbol owner as **LC-1**. The prompt's **F2/F3 remain Medium/Low class issues** are re-confirmed as **LC-2/LC-3**. **Resolved since prior audit: none confirmed** — all five current-tree findings were re-derived from source and remain open; see [findings-and-fixes.md](findings-and-fixes.md#resolved-since-prior-audit).

## Deliverable map

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, positive/negative regressions.
- [verification.md](verification.md) — basis, evidence classes, checks performed and limits.
