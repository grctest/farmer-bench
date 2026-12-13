# Stage 5 - Payroll gate

`unionRepLabourBlock` is a live block on `pay_payroll`, derived from the latest
resolved union-rep labour reply with state-derived freshness. Adjacent wage
paths (`hire_worker`, `resolve_night_emergency`) are not gated (F111-05).

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `consult_union_rep` (`brief`/`question`, `requestKey`/`key`/`letterId`) and `manage_consultation action=request specialistId=union_rep topic=labour` | `consultationToolEntries` orders 92.65 and 92.6, phase `M/A/E` | `consult_union_rep` invoke / request branch | `requestConsultation(state,'union_rep','labour',...)` | `advanceConsultationNight` resolves the reply | One `ConsultationRecord`; same caps and brief rules | Reply alert names the enabling tool | 5,000c fee via `professional_fees`/`cash` | `src/farmbench/tools/registry/consultation.ts#consultationToolEntries`; `src/farmbench/engine/consultation.ts#requestConsultation` | source-verified |
| Effective | `pay_payroll` (`amountCents`/`amount_cents`) | `laborPayrollToolEntries` order 49.9, domain `labor`, phase `M/A/E` | `pay_payroll` invoke | `unionRepLabourBlock` returns `ADVICE_EXPIRED` or `BELOW_ACTION_THRESHOLD`; handler returns that code before posting | - | `unionRepLabourAdvice` picks the latest resolved union-rep labour record; expiry = persisted expiry or arrival + 90 days | Data carries `enablingTool: manage_consultation`, reason and `consultId` | Nothing posts on rejection; on success wages debit `labor` and credit `cash`, comp premium posts separately | `src/farmbench/tools/registry/labor-payroll.ts:51`; `src/farmbench/engine/consultation.ts#unionRepLabourBlock`; `#unionRepLabourAdvice` | source-verified |
| Freshness checked | Same | Same | Same | `stale` compares `now >= expires` on absolute days; a stale reply blocks as `ADVICE_EXPIRED` and forces rebooking | - | `expiresYearIndex`/`expiresDay` from booking | - | - | `src/farmbench/engine/consultation.ts#unionRepLabourAdvice:1197-1212` | source-verified |
| Recoverable | Same | Same | Same | Rebooking after expiry gives a new reply with a new window | - | Legacy records without expiry use arrival + 90 days rather than staying fresh forever | `consult:...:expired` alert with rebooking tool | - | `src/farmbench/engine/consultation.ts#consultationAlerts:1385-1401` | source-verified |
| Ungated adjacent wage paths | `hire_worker`; `resolve_night_emergency` | `laborToolEntries` | hire / emergency invoke | No `unionRepLabourBlock` call; `resolve_night_emergency` accepts a caller `wageCentsPerHour` (positive safe integer) | - | - | - | - | `src/farmbench/tools/registry/labor.ts:316`, `:1621-1632` | source-verified |

## Walk decision

- Union advice gates wage setting from a freshness-checked reply: **present for
  `pay_payroll`**.
- A stale reply forces rebooking: **present** (`ADVICE_EXPIRED` names
  `manage_consultation`).
- Conflicted/verification advice blocks: **present**
  (`BELOW_ACTION_THRESHOLD`).
- No labour advice is neutral (no block): by design.
- Fully functional across wage paths: **no** (F111-05, Low).
