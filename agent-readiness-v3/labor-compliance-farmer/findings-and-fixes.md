# Findings and fixes — labour-compliance farmer (v3)

Severity-ranked findings from a fresh seed-1 audit of the employment-compliance tech tree. This scenario has no v1/v2 findings to restate. Status legend: **NEW** = surfaced by this v3 audit; **still-open** = a known external-data/product-decision residual in the post-v2 cross-persona record; **FIXED** = a post-v2 repair verified during this audit (listed at the end).

## LC-1 — Medium — NEW — Filing deadlines and PPE gaps never reach the agent's daily view

`namedDeadlines` publishes general compliance filings but not the employment filing requirements, so `get_observation` gives no nudge before day 60/120. Seed-1 probe: `get_observation.deadlines` was `[lease_rent, insurance_claim_cutoff]` and a regex over the whole observation found no `labour`, `ppe` or `filing` string. `get_safety_status` has no PPE field.

- Evidence: `src/farmbench/engine/observe.ts:1608-1764` (`namedDeadlines`; compliance loop at `:1749`, 60-day horizon at `:49`), `src/farmbench/tools/registry/compliance.ts:764-784` (static status), `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`get_safety_status`).
- Fix: push both `LABOUR_FILING_REQUIREMENTS` into `namedDeadlines` (`observe.ts:1749-1764`) with `kind: 'labour_filing'`, `daysUntil`, and `enablingTool: 'file_labour_compliance'`; add `daysUntil`/`status` to `get_labour_compliance_status` (`compliance.ts:773-782`); add PPE stock/factor to `get_safety_status`.

## LC-2 — Medium — NEW — The Night follow-up is mis-timed and drift-priced on owner-only farms

`advanceLabourComplianceNight` is called both in the Night helper (`labor-system.ts:554`) and in the non-night `else` branch (`:597`). On an owner-only farm a late filing's follow-up posted at day 61 **afternoon** (same day as the filing) for 1500c; with a hired crew, the same filing's follow-up posted at day 62 **morning** for 3000c. The amount comes from `state.clock.day - dueDay`, so it drifts with when the pass happens rather than being a fixed follow-up.

- Evidence: `src/farmbench/engine/labor-system.ts:534-556,594-600,926-928`; `src/farmbench/engine/labour-compliance.ts:214-264` (`:226` once-per-year guard, `:230-234` clock-based pricing).
- Fix: remove the `:597-600` call so the follow-up is Night-only for both farm shapes; price it from `record.filedDay`/`record.lateDays` rather than the live clock; add a regression test that files late on an owner-only farm and asserts no filing posting before the Night tick.

## LC-3 — Low — NEW — A late filing is charged twice, undisclosed

`fileLabourFiling` charges lateness immediately and `advanceLabourComplianceNight` recharges the same window once per year, so a very late filing can cost up to 2 × cap (90,000c on the minimum-wage report). The tool description and status output mention only the immediate charge.

- Evidence: `src/farmbench/engine/labour-compliance.ts:157-182,230-248`; `src/farmbench/tools/registry/compliance.ts:718-719,730-732`.
- Fix: disclose both charges in the description and success data; if unintended, make the follow-up a `max(0, followUp − record.penaltyCents)` top-up against a single capped annual liability.

## LC-4 — High — still-open — Compliance is penalty avoidance, not an economic edge

Fixed-seed 365-day NAV: opening 26,586,000; no-op 21,178,013; fully compliant with a hired crew 18,859,833 (2.32M *worse*, because idle wages + 6% comp premium buy no production); late filing 20,988,013 (exactly the 190,000c of capped filing fines below no-op). On-time single filing equals the no-op NAV exactly. There is no filing premium, PPE productivity credit, insurance/lender discount or profit-opportunity signal for compliance, and the 190,000c penalty is dwarfed by the ~5.4M baseline season loss.

- Evidence: seed-1 probes (three full years); `README.md:3-7`; `lat.md/agent-readiness#Final remediation pass`; `src/farmbench/engine/labour-compliance.ts:38-53` (caps); `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities`.
- Fix: product/economic decision — add a compliance-linked cash benefit or a compliance-adjusted score bucket so a penalty-free employer ranks above an otherwise identical late one. Do not invent arbitrary constants; this is the known fixed-cost/yield calibration residual. Separately, add an unfiled/missing-PPE entry to `get_profit_levers`.

## LC-5 — Low — NEW — PPE coverage is shallow and invisible

`ppeHazardFactor` takes a single `Math.min` over profiles, so four PPE items give the same 0.5 as one respirator. `get_safety_status` and `buildObservation` show no PPE. The ergonomic/strain roll ignores PPE (`labor-system.ts:109-123`) and the owner roll ignores live heat (`:310-313`), though the main worker roll correctly uses both PPE and heat (`:677-692`).

- Evidence: `src/farmbench/engine/labour-compliance.ts:95-123`; `src/farmbench/engine/safety-system.ts:6-39`; `src/farmbench/engine/labor-system.ts:95-148,299-348,677-693`.
- Fix: document or change stacking (`labour-compliance.ts:116-121`); apply a PPE multiplier to the ergonomic draw and add `heatFactor` to the owner roll; surface PPE in `get_safety_status` with a missing-PPE alert naming `buy_ppe`.

## LC-6 — Info — NEW — Scope is deliberately thin (two filings, no child-labour duties)

`LABOUR_FILING_IDS` has exactly two ids and the full-working-age assumption removes child-labour duties. After day 120 an agent has no further compliance actions; this is by design, not a defect.

- Evidence: `src/farmbench/engine/labour-compliance.ts:13-22,89-92`; `src/farmbench/tools/registry/compliance.ts:718-719,771-772`.
- Fix: none required; keep the documentation. Any expansion is a product decision tied to LC-4.

## LC-7 — Low — NEW — No hiring gate and no proactive payroll deadline

`hire_worker` accepts a crew on day 1 with no filings, and `payrollDueDay` is not a named deadline with an enabling tool. Enforcement is purely price-based after the fact; a 7-day pay run is invisible unless the agent reads labour state.

- Evidence: `src/farmbench/tools/registry/labor.ts:69-157`; `src/farmbench/engine/observe.ts:1608-1764`; `src/farmbench/engine/labor-system.ts:789-900`.
- Fix: add a `payroll` deadline to `namedDeadlines` with `enablingTool: 'pay_payroll'`; optionally return `PREREQUISITE` from `hire_worker` when the current-year filing is missing (product decision).

## Verified post-v2 fixes (not findings)

- **Schema fallbacks expose handler arguments.** `exportToolSchemas()` includes `filingId`/`filing_id` on `file_labour_compliance`, `ppeId`/`ppe_id` on `buy_ppe` and `quantity` on both — a native caller can express the seam (`lat.md/tool-domains#Schema fallbacks`; `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema`). Verified by seed-1 probe.
- **Owner-only Night domain passes run.** `runNightDomainPasses` advances labour-compliance state on owner-only farms (`src/farmbench/engine/labor-system.ts:534-556,594-595`), matching `lat.md/machinery-labor#Labor`. Verified: an owner-only farm filed and received the follow-up (timing defect is LC-2, not a missing pass).
- **Every money path settles.** Filing penalties, follow-ups, PPE purchases, wages, comp premiums and payroll penalties all post balanced ledger lines and move `finance.cashCents`; no no-op or notice-only action was found in the seven stages (`src/farmbench/engine/ledger.ts#postLedgerEntry`).
