# Findings and fixes — labour-compliance farmer

All findings are **source-verified** from the current tree (standard ruleset, default opening, 365-day horizon). No tests were run, no dispatcher probe was authorized, and no live model was invoked. Severity: **Critical** (core-loop blocker, state corruption, harness crash, money mint), **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap), **Medium** (partial mechanic, hidden state, material agent friction), **Low** (localized schema/document/helper drift).

| ID | Severity | Stage | Finding | Current owner symbol |
|---|---|---|---|---|
| LC-1 (prompt F1) | **High** | 3 | Never-filed obligation charged once and marker-frozen below the published cap; a second authority prices it differently and is shadowed | `engine/labour-compliance.ts#advanceLabourComplianceNight`; `engine/finance/payroll-night.ts#payrollPenaltyNight` |
| LC-2 (prompt F2 class) | **Medium** | 4 | PPE quantity above one unit per employed hand is charged but inert | `engine/labour-compliance.ts#usablePPEQuantity`, `#buyPPE` |
| LC-3 (prompt F3 class) | **Medium** | 4 | Only the strongest PPE line counts; lines do not compose and the status readout does not say which line applied | `engine/labour-compliance.ts#ppeHazardFactor`, `#ppeStatus` |
| LC-4 | **Low** | 2 | `followUpCents` is disclosed at filing but charged later, and the preview can overstate the eventual charge | `engine/labour-compliance.ts#fileLabourFiling`, `#labourFilingAnnualLiabilityCents` |
| LC-5 | **Low** | 5 | `pay_payroll` mirrors cash by hand instead of deriving it from the journal | `tools/registry/labor-payroll.ts#laborPayrollToolEntries` |

No **Critical** finding: no core-loop blocker, state-corruption path, harness crash or money mint was found on the persona's public path.

---

## LC-1 — High — never-filed obligation is marker-frozen below its cap; two charge authorities

**Evidence (source-verified).** `src/farmbench/engine/labour-compliance.ts#advanceLabourComplianceNight` (lines 414–449) charges `compliancePenaltyCents(day - dueDay, daily, cap)` on the *first* night past the due day (1 × 1,500 = 1,500c for `minimum_wage_report`), then writes `labour_filing_unfiled:<year>:<id>` into `programsState.applications` and appends a `LabourObligationRecord`. Every later night hits `applications.includes(marker)` (423) and skips, so the charge never grows toward the 45,000c cap published by `get_labour_compliance_status.liabilityPreviews`. `src/farmbench/engine/finance/payroll-night.ts#payrollPenaltyNight` (30–93) uses the **same marker**, and when the optional `extendedSystems.labourCompliance` seam is absent the labour pass returns early (labour-compliance.ts 377–378), so payroll charges `labourFollowUpPenaltyCents` (2 × daily = 3,000c) instead. `src/farmbench/engine/systems.ts` registers labour before finance (193–218) and `finance-system.ts` calls payroll at line 163, so with the seam present payroll is shadowed. Result: the same miss costs 1,500c or 3,000c depending on whether the agent ever bought PPE/filed something; both amounts are far below the published cap, so the worst compliance behaviour is the cheapest. This is the prompt's still-open **F1**, re-confirmed at its current owner.

**Exact fix.**
1. In `engine/labour-compliance.ts#advanceLabourComplianceNight`, keep the marker only for **notice dedup**, never as a charge gate. Charge incrementally: compute `target = compliancePenaltyCents(day - dueDay, requirement.dailyPenaltyCents, requirement.penaltyCapCents)` each night past due, read the obligation's current `chargedCents`, and post `max(0, target - chargedCents)`; update `chargedCents` to the new cumulative total (the `payrollPenaltyAssessedCents` high-water pattern in `finance/payroll-night.ts` 94–175). Cap at `penaltyCapCents`.
2. Keep `LabourObligationRecord.chargedCents` (interface at labour-compliance.ts 77–82) as the cumulative assessed total so `fileLabourFiling.priorChargedCents` (303–308) always credits what was charged; a later filing then pays only the remainder and the total never exceeds the cap.
3. In `engine/finance/payroll-night.ts#payrollPenaltyNight`, delete the unfiled-filing block (30–93) so payroll owns only the independent late-wage penalty (94–175); if it must remain for legacy states, have it read the same cumulative total and post nothing, never write the shared marker.
4. Emit the overdue notice once via `uniqueNoticeId` (already used at 451), not via the charge marker.

**Positive regression.** Never file `minimum_wage_report` and reach day 90: `get_labour_compliance_status.chargedUnfiledPenaltyCents` grows by 1,500c per night to `min(45,000, 30 × 1,500) = 45,000c` with no duplicate same-day postings; filing afterwards posts 0 additional cents.

**Negative regression.** File on day ≤ 60: no obligation, no marker, no notice, zero charge. File on day 61 with no prior night charge: 1,500c posts at filing and the Night follow-up adds exactly 1,500c, for a total of 3,000c ≤ cap; a second follow-up night posts 0.

---

## LC-2 — Medium — PPE quantity past one unit per hand is charged but inert

**Evidence (source-verified).** `labour-compliance.ts#buyPPE` (519) charges `profile.costCents * quantity` for the full caller quantity. `labour-compliance.ts#usablePPEQuantity` (173–176) caps allocation at `Math.min(Math.floor(quantity), Math.max(1, ppeEligibleWorkers(state)))`. `ppeHazardFactor` (185–205) reads only that capped allocation, so units beyond employed headcount never change the hazard multiplier; no code in `src/farmbench` reduces PPE stock after purchase. The tool echoes `usefulQuantity` (compliance.ts 980–982) but still accepts and charges the excess.

**Exact fix.** In `engine/labour-compliance.ts#buyPPE`, compute `const cap = Math.max(1, ppeEligibleWorkers(state))` and `const chargeable = Math.min(quantity, cap)`; use `chargeable` for `costCents` (519) and for the stock line stored at 523–530. Add `excessUnits: quantity - chargeable` to the success result (486–498) and echo it from `tools/registry/compliance.ts#buy_ppe` (975–984). Optionally reject with `EXCESS_PPE_QUANTITY` + `usefulQuantity` instead of silently charging less; do not silently charge more than can be used.

**Positive regression.** With one employed hand, `buy_ppe ppeId=respirator quantity=10` charges 4,500c, stores quantity 1, sets `ppeAllocation.factor = 0.5`, and reports `excessUnits: 9`.

**Negative regression.** With three hands, buying one respirator charges 4,500c, allocates 1, and yields `1 - (1/3)(1-0.5) ≈ 0.833`; `quantity=0` or a non-integer returns `VALIDATION_ERROR` with unchanged state and cash.

---

## LC-3 — Medium — PPE lines do not compose and the readout hides which line applies

**Evidence (source-verified).** `labour-compliance.ts#ppeHazardFactor` (189–204) loops the stock, keeps the single lowest `hazardFactor` (`bestFactor`) and its best allocation, then returns `1 - coverage × (1 - bestFactor)`. A second, weaker line (e.g. `goggles` 0.85 alongside `respirator` 0.5) never changes the result even when it covers hands the respirator does not; the doc claim that PPE "stock measurably changes injury outcomes" is true only for the single strongest line. `ppeStatus` (232–251) publishes per-line `allocated` values but no `appliedPpeId` or composition explanation, so an agent sees no hazard change and cannot tell why.

**Exact fix.** Primary (honest disclosure): add `appliedPpeId: string | null` and `composition: 'strongest_line_only' | 'composed'` to the return of `ppeHazardFactor`/a new `ppeHazardDetail`, carry them into `ppeStatus` (242–250) and surface them in `compliance.ts#get_labour_compliance_status` (1007–1008) and `observe.ts#get_safety_status` (1456–1479). Optional full fix: compose per hazard class — for each of chemical/hearing/eye/cut/fall compute `1 - coverage_i × (1 - f_i)` from the lines that protect that class, then apply the class factor at each consumer (`labor-system.ts#rollInjury` 262/287 and machinery hazard), clamped to 0.2–1; do not multiply unrelated classes into one scalar.

**Positive regression.** With `respirator` + `goggles` stocked, `get_labour_compliance_status` reports `appliedPpeId:'respirator'`, `composition:'strongest_line_only'` and a factor of 0.5 at full cover, or (with the full fix) a class-aware factor that changes when a relevant second class is bought.

**Negative regression.** Empty stock still yields factor 1 and `appliedPpeId:null`; a single line still yields exactly its profile factor scaled by `allocated/heads`; `rollInjury` continues to consume the clamp from `safety-system.ts#safetyIncidentRate`.

---

## LC-4 — Low — filing liability preview is not the immediate charge and can overstate it

**Evidence (source-verified).** `labour-compliance.ts#labourFilingAnnualLiabilityCents` (254–265) returns `min(cap, priorCharged + penalty + followUp)`, where `followUp = labourFollowUpPenaltyCents` whenever `lateDays > 0`. `fileLabourFiling` (321–340) posts only `penaltyCents = fullPenalty - priorCharged`; the follow-up remainder is charged by `advanceLabourComplianceNight` (400–406) as `max(0, followUp - record.penaltyCents)`. With no prior Night charge, filing on day 61 previews 4,500c but the eventual total is 1,500 + 1,500 = 3,000c — the preview overstates by 1,500c. The tool publishes the preview as `annualLiabilityCents` (`compliance.ts` 951), so the immediate cash drop differs from the advertised figure.

**Exact fix.** Split the disclosure around the authority that actually charges. Let `full = compliancePenaltyCents(lateDays, daily, cap)` and `followUp = lateDays > 0 ? labourFollowUpPenaltyCents(requirement) : 0`. Change `labourFilingAnnualLiabilityCents` to return `{ immediateCents: max(0, full - priorCharged), pendingNightChargeCents: max(0, followUp - max(0, full - priorCharged)), annualLiabilityCents: min(cap, max(full, priorCharged + followUp)) }` — this mirrors `fileLabourFiling`'s `penaltyCents` and `advanceLabourComplianceNight`'s `max(0, followUp - record.penaltyCents)` instead of adding both in full. Have `compliance.ts#file_labour_compliance` (947–952) publish all three. If a single immediate figure is preferred, post the follow-up inside `fileLabourFiling` with a once-key and stamp `penalizedYears` so the Night pass charges 0; do not leave a preview that cannot be realized.

**Positive regression.** Filing one day late with no prior charge returns `immediateCents:1500`, `pendingNightChargeCents:1500`, `annualLiabilityCents:3000`; the Night posts 1,500c once and total cash out is 3,000c. Filing on the due day returns all zeros and posts nothing.

**Negative regression.** After a Night obligation charge of 1,500c on day 61, filing on day 62 returns `immediateCents:1500` and `pendingNightChargeCents:1500`; the Night follow-up posts 1,500c once (total 4,500c = the published annual liability) and a later night posts 0.

---

## LC-5 — Low — `pay_payroll` mirrors cash by hand

**Evidence (source-verified).** `tools/registry/labor-payroll.ts#laborPayrollToolEntries` posts balanced wages and premium entries via `postLedgerEntry` (113–148) but returns `finance: { ...state.finance, cashCents: state.finance.cashCents - totalCents }` (203–206). `engine/labour-compliance.ts#buyPPE` (547–550) and `#fileLabourFiling` (359–362) correctly derive cash from `accountBalanceCents(ledger,'cash')`, so the payroll path is the outlier: a previously skewed `finance.cashCents` is preserved rather than corrected by the journal.

**Exact fix.** In `labor-payroll.ts`, import `accountBalanceCents` from `../../engine/ledger.ts` and replace line 205 with `cashCents: accountBalanceCents(ledger, 'cash')` after both postings. Keep the existing `totalCents > state.finance.cashCents` affordability guard (103–112) unchanged.

**Positive regression.** With a deliberately skewed opening `finance.cashCents`, a successful payment returns cash equal to `accountBalanceCents(ledger,'cash')`, and the ledger still balances.

**Negative regression.** An unaffordable or over-payment attempt returns the original state and cash unchanged with `INSUFFICIENT_FUNDS` / `VALIDATION_ERROR` and the appropriate enabling tool.

---

## Resolved since prior audit

**None confirmed** for the prompt's F1/F2/F3 set: the prior matching audit reported "None confirmed" and all three were re-derived from current source and remain open — F1 as LC-1 (High), F2/F3 as LC-2/LC-3 (Medium). The two additional Low items (LC-4, LC-5) were also re-derived and remain open. Historical reports were read from git **as leads only**; no prior finding was treated as current evidence.

| Historical lead | Current status | Re-derivation |
|---|---|---|
| Prompt **F1** / LC-1 / F-83-2 — dual unfiled penalty authority, marker-frozen undercharge | **Still open (High)** → LC-1 | `labour-compliance.ts#advanceLabourComplianceNight` 414–449; `finance/payroll-night.ts#payrollPenaltyNight` 30–93; `systems.ts` 193–218 |
| Prompt **F2** — PPE quantity past headcount inert / F-83-1 | **Still open (Medium)** → LC-2 | `labour-compliance.ts#usablePPEQuantity` 173–176; `#buyPPE` 519 |
| Prompt **F3** — PPE lines do not compose | **Still open (Medium)** → LC-3 | `labour-compliance.ts#ppeHazardFactor` 189–204; `#ppeStatus` 232–251 |
| Prior LC-4 — follow-up previewed at filing, charged later | **Still open (Low)** → LC-4 | `labour-compliance.ts#labourFilingAnnualLiabilityCents` 254–265; `#fileLabourFiling` 321–340 |
| Prior LC-5 — cash mirrored by hand | **Partially resolved**: the `buyPPE` half is resolved (now `accountBalanceCents` at `#buyPPE` 547–550); the `pay_payroll` half is **still open (Low)** → LC-5 | `labor-payroll.ts` 203–206 vs `labour-compliance.ts` 361, 548 |
| Older F-83-3 — PPE capitalized to `equipment` and never consumed | **Still source-true**; represented in LC-3's accounting note rather than re-raised as a separate finding | `labour-compliance.ts#buyPPE` 531–539; no stock consumer in `src/farmbench` |
| Older F-83-4 — absent implementation-map docs (`lat.md/agent-readiness.md` etc.) | **Not applicable** to this prompt's doc list; those files are still absent and are not re-reported | filesystem glob of `lat.md/*.md` |
| Older LC-4 (an earlier revision) — `buy_ppe` rejection returns empty `data` | **Not re-raised as a separate finding**; the engine code is still on the result (`compliance.ts` 984) and the finding set is capped to current material items | `compliance.ts` 975–985 |
