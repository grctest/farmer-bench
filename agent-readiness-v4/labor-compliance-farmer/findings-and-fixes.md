# Findings and fixes — labour-compliance farmer (v4)

Severity-ranked, re-derived against current source. New prompt 83 with no v1/v2 folder; related v3 `worker-safety-ppe-farmer` overlap was re-derived independently. No runtime probe was run; every finding is **source-verified, runtime not re-probed**.

## Status summary

| ID | Severity | v3 | v4 | One-line change |
|---|---|---|---|---|
| LC-2 | Medium | NEW | FIXED | Follow-up night-only and fixed-priced. |
| LC-4 | High | still-open | PARTIAL | Floor enforced, 2/3 profitable; no compliance premium. |
| LC-1 | Medium | NEW | still-open | No deadline/PPE observation. |
| LC-3 | Low | NEW | still-open | Double charge still undisclosed. |
| LC-5 | Low | NEW | still-open | PPE stacking/roll coverage unchanged. |
| LC-6 | INFO | NEW | still-open | Thin tree unchanged. |
| LC-7 | Low | NEW | still-open | No hiring gate/payroll deadline. |

## LC-2 — Medium — FIXED

**Evidence.** `advanceLabourComplianceNight` now has a single caller inside `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:563`), eliminating the v3 non-night `else` call. Its follow-up amount is now `labourFollowUpPenaltyCents(requirement)` (`src/farmbench/engine/labour-compliance.ts:241-255`), a fixed once-per-year charge rather than one derived from the live clock (`:234-242` guards `penalizedYears`). The day-61-afternoon vs day-62-morning drift is gone. **Fix.** None.

## LC-4 — High — PARTIAL

**Evidence.** `docs/reference/scripted-year-baseline.json` enforces `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` (`scripts/check-reference-year.ts`): seeds 2/3 profitable, seed 1 −478,835c. `lat.md/validity-evidence.md:11` still defers a higher calibrated floor to external data. `fileLabourFiling`/`buyPPE` settle real fines/equipment (`labour-compliance.ts:137-221,274+`), but there is still no compliance-linked cash benefit, score bucket or profit-opportunity signal. Note that a hired crew buys no production inside the compliance-only strategy, so a paperwork-clean year remains more costly than a no-op year. **Fix.** Product/economic decision: add a compliance reward or score bucket, and an unfiled/missing-PPE entry to `get_profit_levers`; do not invent constants.

## LC-1 — Medium — still-open

**Evidence.** `src/farmbench/engine/observe-alerts.ts` (`namedDeadlines`) publishes lease, insurance and compliance filing deadlines but no `LABOUR_FILING_REQUIREMENTS` entries with `kind:'labour_filing'`. `get_labour_compliance_status` data is `{requirements, filings, ppe, ppeHazardFactor}` with no `daysUntil`/per-record status (`src/farmbench/tools/registry/compliance.ts:858-870`), and `get_safety_status` has no PPE field. Source-verified, runtime not re-probed. **Fix.** Push both `LABOUR_FILING_REQUIREMENTS` into `namedDeadlines` with `daysUntil` and `enablingTool:'file_labour_compliance'`; add PPE stock/factor to `get_safety_status`.

## LC-3 — Low — still-open

**Evidence.** `fileLabourFiling` charges lateness immediately (`labour-compliance.ts:168-193`) and `advanceLabourComplianceNight` posts a second bounded follow-up (`:241-255`), so a very late filing can cost up to 2× the cap. The tool description/status mention only the immediate charge (`src/farmbench/tools/registry/compliance.ts:858-870`). **Fix.** Disclose both charges in the description/success data; if unintended, make the follow-up a `max(0, followUp − record.penaltyCents)` top-up against one capped annual liability.

## LC-5 — Low — still-open

**Evidence.** `ppeHazardFactor` uses a single `Math.min` over profiles (`labour-compliance.ts:123-134`), so four PPE items give the same factor as one respirator. No PPE appears in `get_safety_status` or observation; the ergonomic and owner injury rolls do not apply the PPE multiplier (`src/farmbench/engine/labor-system.ts`). **Fix.** Document stacking or change it; apply PPE to the ergonomic draw; add a missing-PPE alert naming `buy_ppe`.

## LC-6 — INFO — still-open

**Evidence.** `LABOUR_FILING_IDS` has exactly two ids and the full-working-age assumption removes child-labour duties (`src/farmbench/engine/labour-compliance.ts:49+`); after the last due day an agent has no further compliance actions. **Fix.** None; this is by design and tied to LC-4 if expanded.

## LC-7 — Low — still-open

**Evidence.** `hire_worker` (fallback keys at `src/farmbench/tools/registry/labor.ts`) accepts a crew with no filing gate, and `payrollDueDay`/`PAYROLL_DEADLINE_DAYS = 7` (`src/farmbench/engine/labour-management.ts:534`) is not a named deadline with an enabling tool in `observe-alerts.ts`. **Fix.** Add a `payroll` deadline with `enablingTool:'pay_payroll'`; optionally return `PREREQUISITE` from `hire_worker` when the current-year filing is missing.

## Verified post-v2 fixes still present

Fallback schemas expose `filingId`/`filing_id`, `ppeId`/`ppe_id` and `quantity` (`src/farmbench/tools/input-schema-fallbacks.json`); `runNightDomainPasses` advances owner-only labour-compliance state (`labor-system.ts:541-564`); every money path (fines, follow-ups, PPE, wages, comp premium, payroll penalty) posts balanced ledger lines (`src/farmbench/engine/ledger.ts#postLedgerEntry`).

## v3 findings closed by applied fixes

LC-2 is verified closed by the post-v3 payroll-lateness fix. LC-4 is partially closed by the enforced floor. LC-1, LC-3, LC-5, LC-6 and LC-7 remain open. No NEW or REGRESSED defects in v4.
