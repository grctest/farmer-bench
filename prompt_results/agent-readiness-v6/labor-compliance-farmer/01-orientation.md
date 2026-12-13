# Stage 1 - Orientation

Source-only: no seed, no probe. Claims **source-verified**.

Tools: `get_labour_compliance_status` (`compliance.ts:985`, compliance domain, phase `*`), `get_safety_status` (`observe.ts` group), `get_upcoming_obligations` (`finance.ts`), `get_observation`.

| Needed before a deadline | Source | Visible? |
| --- | --- | --- |
| Filing requirements | `LABOUR_FILING_REQUIREMENTS` returned verbatim: id, name, dueDay, daily penalty, cap | Yes |
| Filed records | `filings` (id, filingId, yearIndex, filedDay, lateDays, penaltyCents, penalizedYears) | Yes |
| PPE stock | `ppe` plus `ppeAllocation` (`ppeStatus`: eligible workers, factor, per-line quantity/allocated) | Yes |
| Hazard factor | `ppeHazardFactor` | Yes |
| Wages payable / payroll deadline | `get_upcoming_obligations` (payroll item from `wagesPayableCents`, `payrollDueYearIndex/Day`, overdue flag) and `get_observation` cashFlow | Yes |
| Injury notices | `WORKER_INJURY` / `WORKER_ILLNESS` notices in the observation; `get_safety_status` recent notices | Yes |
| Unfiled penalties | `unfiledMarkers`, `obligations`, `chargedUnfiledPenaltyCents`, `liabilityPreviews` | Yes |

Evidence matrix: Exposed pass, Reachable pass, Executed pass (pure read), Effective pass, Observable pass, Settled n/a, Repeatable pass.

Stage verdict: **fully functional**.
