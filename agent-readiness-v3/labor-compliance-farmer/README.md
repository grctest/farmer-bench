# Agent readiness review (v3) — the labour-compliance farmer

This folder audits whether an AI agent can run **one narrow strategy end-to-end**: a paperwork-clean employer whose edge is employment filings, PPE stock and on-time payroll, played through FarmBench's public tool surface over a full 365-day season. It compares the intent in the non-test `lat.md/` knowledge graph plus the root `README.md` against the **current** shipped code, and verifies the key claims with fixed-seed (`1`) dispatcher probes. No live model provider was invoked.

This is a genuine re-analysis derived from current source and seed-1 probes. The scenario has no v1/v2 folder; the closely related v3 `worker-safety-ppe-farmer` audit was skimmed for context only, with no findings or line numbers copied. All citations below were checked against current files.

## Scope

- **In scope:** `get_labour_compliance_status` orientation; minimum-wage and guest-worker filing deadlines and immediate lateness pricing; the once-per-year follow-up charge; PPE stocking and its effect on worker and owner Night injury rolls; payroll settlement inside the 7-day deadline and compounding late-pay penalties; the full-working-age scope assumption; and whether a fixed-seed year rewards compliant employment through cash settlement and NAV.
- **Out of scope:** skill development, safety-exposure management beyond PPE, hiring-market timing, marketing and trade, the farmer's home life, illness/retirement/succession, and model-provider evaluation (`prompts/83-labor-compliance-farmer.md` section 5).

## Method

1. Read every non-test `lat.md/*.md` file plus the root `README.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), with special attention to `lat.md/compliance-trade.md`, `lat.md/machinery-labor.md`, `lat.md/environmental-systems.md`, `lat.md/finance.md`, `lat.md/tool-domains.md` and `lat.md/tool-catalog.md`. Semantic `lat search` was unavailable without an LLM key, so direct reads were used.
2. Confirmed there is no v1/v2 folder for this scenario; skimmed the related v3 `worker-safety-ppe-farmer` audit for context only.
3. Adopted an agent's perspective: fresh `createRun({ seed: '1' })` → `createSession` → `invokeTool`, using the public dispatcher with no live model. Probes covered tool discovery (401 registered tools), status/filing/PPE tool schemas, on-time and late filing, the bounded follow-up and its ledger postings, PPE hazard factor, `get_observation` deadline coverage, hiring and `pay_payroll` with overdue penalty, and three full 365-day runs (no-op, compliant, late).
4. Cross-checked all seven stages against the handlers, engine systems, Night passes, ledger, observation and invariants, and verified every symbol named in `prompts/83-labor-compliance-farmer.md` section 4.

Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` or `src/<path>#<symbol>`.

## Bottom line (fresh)

The employment-compliance tree is **live and settles real money end to end**, but it is observability-thin and economically cosmetic. The core loop works: `get_labour_compliance_status` publishes both filing requirements, due days, daily penalties and caps plus PPE stock and the current hazard multiplier (`src/farmbench/tools/registry/compliance.ts:764-784`); `file_labour_compliance` prices lateness immediately and posts a `fines`/`cash` line (`src/farmbench/engine/labour-compliance.ts:126-211`); the once-per-year follow-up posts a second bounded line and records `penalizedYears` (`:214-264`); `buy_ppe` stocks real equipment and drops the hazard multiplier from 1.0 to 0.5 for a respirator (`:267-332`); and `pay_payroll` settles the wage bill plus a 6% comp premium with a compounding nightly penalty on misses (`src/farmbench/tools/registry/labor-payroll.ts:14-146`, `src/farmbench/engine/finance/payroll-night.ts:13-60`). Post-v2 fixes are present and verified: fallback schemas expose `filingId`/`filing_id`, `ppeId`/`ppe_id` and `quantity`, and the owner-only Night domain pass does advance labour-compliance state.

What breaks or degrades NOW:

- **Filing deadlines and PPE gaps never reach the daily observation.** `namedDeadlines` publishes general compliance filings but not `LABOUR_FILING_REQUIREMENTS`, and `get_safety_status` has no PPE field. A seed-1 `get_observation` contained no `labour`, `ppe` or `filing` string anywhere; the only deadlines were lease rent and an insurance cutoff. The agent must know to call the status tool unprompted.
- **The "Night" follow-up is mis-wired on owner-only farms** — it fires on a non-Night phase, and its amount drifts with when the pass happens (1500c on day 61 afternoon owner-only versus 3000c on day 62 morning with a hired crew, for the same late filing).
- **A late filing is charged twice with no disclosure** in the tool description or status output.
- **Compliance has no upside.** On seed 1, a no-op year ends at NAV 21,178,013; an on-time filings + PPE + hired-crew + on-time-payroll year ends at 18,859,833 (2.3M worse, because wages and comp premium buy no production in this strategy); a late-filing year ends at 20,988,013, exactly the 190,000c of capped filing fines below no-op. The only economic effect of paperwork is avoiding penalties.

Seed-1 probe highlights: 401 tools; schema keys include `filingId`, `ppeId`, `quantity`; day-1 filing `penaltyCents 0`; day-61 filing `penaltyCents 1500` plus a second 1500c follow-up posting; respirator `ppeHazardFactor 0.5`; `get_observation` deadlines = `lease_rent` + `insurance_claim_cutoff` only; hire → day-11 `wagesPayableCents 60000`, `overdue 2`, `assessed 2424`, `pay_payroll` paid 60000 + 3600 premium.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| LC-1 | Medium | NEW | Employment filing deadlines and PPE gaps are absent from `buildObservation` and `get_safety_status`; no enabling nudge before a penalty lands. |
| LC-2 | Medium | NEW | `advanceLabourComplianceNight` runs on non-Night phases for owner-only farms and prices the follow-up from the current day, so timing and amount drift. |
| LC-3 | Low | NEW | A late filing is charged immediately and again as a follow-up (up to 2x cap), but neither the tool description nor status discloses the second charge. |
| LC-4 | High | still-open | Compliance never pays: seed-1 compliant-with-crew NAV is 2.3M below no-op, and late filing only costs the 190,000c capped fines. Requires economic calibration/product decision. |
| LC-5 | Low | NEW | PPE discounts take a single `Math.min` (all four items = one respirator), are invisible to `get_safety_status`, and the ergonomic and owner injury rolls ignore them. |
| LC-6 | Info | NEW | The tree is deliberately thin: exactly two filings, no child-labour duties; agents expecting a broader employment-compliance surface will find nothing else. |
| LC-7 | Low | NEW | No filing gate on hiring and no proactive payroll deadline in observation; enforcement is purely price-based after the fact. |

Status legend: **NEW** = surfaced by this v3 audit; **still-open** = a live limitation already tracked as an external-data/product-decision residual in the v2/v3 cross-persona record; **FIXED** = verified repaired by an earlier pass (none of the findings above are fixed; the verified post-v2 fixes are listed in the stage docs).

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — `get_labour_compliance_status`, deadlines, PPE readout, observation |
| [stage-2-filings.md](stage-2-filings.md) | Filings — minimum-wage / guest-worker records and immediate lateness pricing |
| [stage-3-follow-ups.md](stage-3-follow-ups.md) | Follow-ups — bounded once-per-year charge on late records |
| [stage-4-ppe.md](stage-4-ppe.md) | PPE — stocking and measured effect on worker and owner injury rolls |
| [stage-5-payroll.md](stage-5-payroll.md) | Payroll — 7-day deadline, `pay_payroll`, compounding late-pay penalty |
| [stage-6-scope-limits.md](stage-6-scope-limits.md) | Scope limits — full-working-age workforce and the thin compliance tree |
| [stage-7-profit.md](stage-7-profit.md) | Profit — 365-day settlement, penalty avoidance vs NAV outcome |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact file/symbol-level fixes |

## Severity legend

- **Critical** — a documented core action is unusable or crashes the run (none found; the compliance core is wired).
- **High** — the strategy's headline promise is unmet (LC-4: no profitability reward for a paperwork-clean employer).
- **Medium** — a competent agent can still proceed, but the loop is degraded, mis-timed or misleading (LC-1/2).
- **Low / Info** — robustness, cohesion, documentation, scope or evidence caveats (LC-3/5/6/7).
