# Stage 7 — Safety, PPE and health

Persona: seed `1`, `standard`, canonical opening, 365-day horizon. Runtime **not re-probed**.

## Evidence matrix

| Trace element | Exact source symbol (file:line) | Verified reality | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `buy_ppe`, `file_labour_compliance`, `get_labour_compliance_status` (`lat.md/compliance-trade.md:49-53`); `manage_workforce action=certify` for `sprayer_applicator`/`wps_handler` | Tools exposed; no spray-specific PPE action | source-verified |
| Registration / availability predicate | `src/farmbench/tools/registry/compliance.ts` (`complianceToolEntries`) | Provider-visible, no spray-domain predicate | source-verified |
| Handler | `buyPPE` `src/farmbench/engine/labour-compliance.ts:409-425`; `fileLabourFiling` `:202+`; activation safety gate `src/farmbench/tools/registry-work-order-activation.ts:216-252` | Real handlers | source-verified |
| Engine mutation | `PPE_PROFILES` `labour-compliance.ts:124-138` (respirator/gloves/goggles/hearing); `ppeHazardFactor` `:152-163`; `ppeStatus` `:166-185`; `heatInjuryFactor` `src/farmbench/engine/safety-system.ts:73+` used in `rollInjury` `src/farmbench/engine/labor-system.ts:775-787`; `LABOUR_FILING_IDS` `labour-compliance.ts:20-23` | PPE and heat change Night injury rolls; filings price deadlines; no spray-specific PPE requirement or pesticide-applicator filing (SH-09) | source-verified |
| Scheduler / Night caller | `advanceLabourComplianceNight` `labor-system.ts:612`; `rollInjury` Night-only `:777-812`; owner exposure `:298-367` | Health/filings advance at Night | source-verified |
| Persisted state + invariants | `LabourComplianceState` `labour-compliance.ts:92-98`; `WorkerState.injury` `src/farmbench/engine/labor.ts:4-8,34`; `injury.daysRemaining` decremented `labor-system.ts:727-733` | Health persists across Night | source-verified |
| Observation / alert | `get_labour_compliance_status`, `observe.ts:1180` publishes heat factor; `WORKER_INJURY`/`WORKER_COMP_CLAIM` notices `labor-system.ts:792-812,953-963` | PPE/injury consequences observable | source-verified |
| Ledger / NAV settlement | `buyPPE` posts cost; comp claim posts `insurance/cash` `labor-system.ts:934-963`; late filing penalty `labour-compliance.ts:39-46` | Real costs | source-verified |

## Full trace

- **Public tool/action + schema.** `buy_ppe(ppeId, quantity)`, `file_labour_compliance(filingId)`, `get_labour_compliance_status`. `spray_field` does not accept a PPE id or check PPE stock.
- **Registration/availability.** Compliance tools are single registered entries; no hidden availability gate.
- **Handler.** `buyPPE` validates `PPE_PROFILES` and charges stock; `fileLabourFiling` prices lateness immediately; activation `evaluateWorkSafety({task:'pesticide_handling'})` checks `wps_handler`, not PPE stock.
- **Engine mutation.** `ppeHazardFactor` is the minimum hazard factor of any usable PPE line (one per employed hand) and feeds both worker `rollInjury` (ergonomic + safety incident, heat-scaled) and the owner injury roll; `certified` hands halve serious-injury conditions (`labor-system.ts:120-128`).
- **Scheduler/Night.** Night passes call `advanceLabourComplianceNight`; injuries decrement and block availability; missing PPE / expired filing / hot weather materially change injury and penalty outcomes — **not** just notices.
- **Persisted state/invariants.** PPE stock, filings and injuries live in optional seams; health survives Night.
- **Observation/alert.** Heat factor in observation; PPE allocation via `ppeStatus`; injury/comp notices with costs.
- **Ledger/NAV.** PPE purchase, late filing and comp claim all post balanced entries.

## Seven gates

| Gate | Result | Why |
|---|---|---|
| Exposed | Pass | Compliance/PPE tools exposed |
| Reachable | Pass | Cash-gated only |
| Executed | Pass | Live Night caller for PPE/heat injury |
| Effective | Partial | Generic injury effect real; no spray-specific PPE consumption or applicator filing (SH-09) |
| Observable | Pass | Status tools and notices |
| Settled | Pass | Costs posted; health persists |
| Repeatable | Not re-probed | — |

## Stage verdict

**Partially functional.** PPE profiles, filings and `heatInjuryFactor` are live and consequential on Night injury rolls, but the work order neither checks nor consumes a spray-specific PPE profile, and `LABOUR_FILING_IDS` contains only `minimum_wage_report` and `guest_worker_plan` — no pesticide-applicator filing.
