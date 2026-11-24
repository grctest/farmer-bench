# Labour-compliance farmer — agentic readiness audit (v4)

Fresh current-state re-analysis of scenario 83 (`prompts/83-labor-compliance-farmer.md`): can an AI agent run a paperwork-clean employer strategy — on-time filings, bounded follow-ups, PPE stock and payroll inside deadlines — end-to-end over a 365-day season?

## Scope

- In scope: orientation (`get_labour_compliance_status`), filings and immediate lateness pricing, once-per-year follow-ups, PPE and hazard rolls, payroll, full-working-age scope, profit (prompt §3); the named §4 symbols in `labour-compliance.ts`, `labor-management.ts`, `safety.ts`, `labor.ts`/`compliance.ts`, `observe.ts#buildObservation`.
- Out of scope: skill development, safety-exposure management beyond PPE, hiring-market timing, marketing, household life and succession.

## Method

1. Read `prompts/83-labor-compliance-farmer.md` in full; read `agent-readiness-v3/labor-compliance-farmer/` README + findings + all seven stage docs. v1/v2 have no scenario folder; related `worker-safety-ppe-farmer` docs were consulted only for reference. Read `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2, Post-v2, Final, V3 sweep, V3 findings remediation); the "crew specialty and payroll lateness" claim was re-verified.
2. Re-opened every cited `src/...` file and confirmed each symbol/line against the current tree, including the reference baseline.
3. No runtime probe was run for this scenario; all findings are **source-verified, runtime not re-probed**. No probe result is fabricated.

## Fresh bottom line

The employment-compliance tree is **live, settled and now correctly timed**. Confirmed **FIXED since v3**: LC-2 — `advanceLabourComplianceNight` is now night-only (`src/farmbench/engine/labor-system.ts:563` inside `runNightDomainPasses`) and prices the follow-up from a fixed `labourFollowUpPenaltyCents(requirement)` (`src/farmbench/engine/labour-compliance.ts:241`), removing the phase-timing and clock-drift defect. Earlier post-v2 fixes (schema fallbacks expose filing/PPE/quantity; owner-only Night domain passes run) are still present.

Genuinely **still-open / partial**: LC-1 (filing deadlines and PPE gaps never reach observation; status publishes requirements but no `daysUntil`/status), LC-3 (a late filing is still charged twice with no disclosure), LC-4 (compliance is still pure penalty avoidance — floor enforced and 2/3 seeds profitable, but no compliance premium and seed 1 negative), LC-5 (PPE discounts take a single `Math.min`, ergonomic/owner rolls ignore them), LC-7 (no hiring gate or proactive payroll deadline). LC-6 is the unchanged INFO scope note. No REGRESSED defects. Verdict: the loop settles real money and no longer mis-times penalties; it remains observability-thin and economically cosmetic.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| LC-1 | Medium | still-open | Filing deadlines/PPE gaps absent from observation and status `daysUntil`. |
| LC-2 | Medium | FIXED | Follow-up is night-only and fixed-priced; timing/drift defect closed. |
| LC-3 | Low | still-open | Late filing charged twice with no disclosure. |
| LC-4 | High | PARTIAL | Floor enforced, 2/3 profitable; no filing premium, seed 1 negative. |
| LC-5 | Low | still-open | Single `Math.min` PPE stacking; ergonomic/owner rolls ignore PPE. |
| LC-6 | INFO | still-open | Deliberately thin tree (two filings, no child-labour duties). |
| LC-7 | Low | still-open | No hiring gate or proactive payroll deadline. |
| post-v2 fixes | — | FIXED | Schema fallbacks and owner-only Night passes remain verified present. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Status read, deadlines, PPE readout, observation |
| [stage-2-filings.md](stage-2-filings.md) | Minimum-wage/guest-worker filings and lateness pricing |
| [stage-3-follow-ups.md](stage-3-follow-ups.md) | Bounded once-per-year follow-up charge |
| [stage-4-ppe.md](stage-4-ppe.md) | PPE stocking and measured effect on injury rolls |
| [stage-5-payroll.md](stage-5-payroll.md) | 7-day deadline, `pay_payroll`, compounding penalty |
| [stage-6-scope-limits.md](stage-6-scope-limits.md) | Full-working-age workforce and the thin tree |
| [stage-7-profit.md](stage-7-profit.md) | 365-day settlement, penalty avoidance vs NAV |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **High** — the strategy's headline promise is unmet.
- **Medium** — a competent agent can proceed but the loop is degraded or misleading.
- **Low** — robustness, cohesion or disclosure caveat.
- **INFO** — context finding, no defect claimed.
- Status: **FIXED** verified closed; **PARTIAL** improvement with residual; **still-open** re-confirmed; **NEW**/**REGRESSED** none for this scenario.
