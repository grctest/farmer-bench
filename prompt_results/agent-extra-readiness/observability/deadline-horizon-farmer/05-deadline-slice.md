# Stage 5 — Deadline slice

## Question

Does `buildObservation` merge both horizons into `deadlines` without dropping the long ones?

## Intended contract (docs)

`lat.md/tools.md#Observations` (line 25) and `lat.md/finance.md#Obligations, tax, and bankruptcy` (line 35): the observation merges a 3-day payable view with a 60-day named view; `DeadlineObservation` is the structured record (`src/farmbench/engine/observe.ts#DeadlineObservation:336-352`). `lat.md/design-decisions#Hash order` (line 29) requires code-unit sorting.

## What works

- `buildObservation:975-1005` builds `deadlines` from three sources and sorts by `daysUntil` then `byId` (code-unit order), exactly as documented. `--seed 1` trace confirmed 10 distinct kinds appear over the year and **zero** horizon violations for named entries (all within `-7..60` except the RMA special case).
- Long deadlines are not dropped: `lease_notice`/`lease_renewal` (day 125, 60 out), `safety_inspection` and `estimated_tax_payment` (day 30, 60 out), `tax_return` (day 305, 60 out) all entered the slice at their 60-day point and persisted as the window closed.
- Feedback does work for some kinds: `compliance_filing` uses `complianceFiledDay` (`:1828-1839`), `labour_filing` checks filed records (`:1840-1859`), and the safety deadline is gated on `safetyDone` (`:1870-1882`). `getObservation` is cached by state identity (`OBSERVATION_CACHE`, `:53-55`), so any state mutation rebuilding the view refreshes these.

## What is broken or missing for an AI agent

- **The RMA Dec-10 cutoff bypasses the horizon filter.** It is appended as a literal object at `observe.ts:989-1002` with no `daysUntil` gate, while the adjacent named spread is filtered at `:984-988`. Day-1 probe: `{"id":"insurance:rma:dec10_cutoff","kind":"insurance_claim_cutoff","daysUntil":343}`; the trace shows it present on **all 365 days** (`maxDaysUntil:343`, `minDaysUntil:-21`, count 741). It occupies one of only five day-1 deadline slots, advertising an action (`report_crop_loss`) that cannot be meaningfully taken until a loss occurs. This contradicts the documented 60-day horizon and dilutes the slice. See F4.
- **No lower-bound symmetry:** the near-term half of the merge has no `>= -7` floor (`:983`), so overdue payables appear with arbitrarily negative `daysUntil` (probe `overdue.ts`: -9, -8). See F6.
- **`deadlines` is not clipped to a maximum count**, unlike `notices` (`MAX_OBSERVED_NOTICES = 100`, `:42`) and opportunities (`MAX_OBSERVED_OPPORTUNITIES = 8`, `:45`). With many contracts/policies/filings the slice can grow; no probe day exceeded ~12 entries at seed 1, so this is latent, not observed.

## Fix

Move the RMA entry into `namedDeadlines` so the single `-7..60` filter governs it, or add the same filter at the append site (F4). Apply the `-7` floor to the near-term half (F6). Add a `MAX_OBSERVED_DEADLINES` cap and a seed-1 assertion that no named deadline exceeds 60 days out.

## Evidence citations

`--seed 1` probes `orient.ts` (`deadlines_day1`), `trace.ts` (`insurance_claim_cutoff` first day 1 / `maxDaysUntil:343` / `minDaysUntil:-21`, `HORIZON_VIOLATIONS count 0` for other kinds), `overdue.ts`; `src/farmbench/engine/observe.ts#buildObservation:667`, `:975-1005`, `:989-1002`, `:53-55`, `#DeadlineObservation:336`; `lat.md/tools.md#Observations:19-25`.
