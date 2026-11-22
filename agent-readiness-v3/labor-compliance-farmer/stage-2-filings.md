# Stage 2 — Filings

Intended behavior: an agent records a minimum-wage report and a seasonal guest-worker plan; each record is accepted once per crop year, and a late record is priced immediately from its lateness against the published daily penalty and cap. The intent is in `lat.md/compliance-trade.md#Employment compliance and PPE` — `fileLabourFiling` "records a filing and prices lateness immediately".

## What works now

- **`file_labour_compliance` is exposed, reachable and functional.** Tool at `src/farmbench/tools/registry/compliance.ts:711-735`, `phase: 'M/A/E'`. It validates `filingId`/`filing_id` with `isLabourFilingId`, delegates to `fileLabourFiling`, and returns `penaltyCents` on success (`src/farmbench/engine/labour-compliance.ts:126-211`).
- **Immediate lateness pricing is real and settled.** `lateDays = max(0, clock.day - requirement.dueDay)` (`:157`) and `penaltyCents = compliancePenaltyCents(lateDays, daily, cap)` (`:158-162`), which is `min(cap, daysLate × daily)` (`src/farmbench/engine/compliance-system.ts:5-11`). When the penalty is non-zero it posts a balanced `fines`/`cash` ledger entry and updates `finance.cashCents` from the ledger (`:163-182`, `:195-208`). Seed-1 probe: filing `minimum_wage_report` on day 1 → `OK`, `penaltyCents 0`; filing it on day 61 (due 60) → `OK`, `penaltyCents 1500`, and the ledger contained `POST … "Late labour filing: minimum_wage_report"` debiting `fines` 1500 and crediting `cash` 1500.
- **Duplicate, cap and unknown-filing guards work.** `ALREADY_FILED` (`:149-156`), `RECORD_CAP_EXCEEDED` (`:146-148`), `UNKNOWN_PROGRAM` (`:143`) and tool-level `VALIDATION_ERROR` for a bad id (`compliance.ts:722-725`). Probe: a second day-1 filing returned `ALREADY_FILED`.
- **The filing date is engine-owned, not caller-trusted.** `fileLabourFiling` uses `state.clock.day` directly (`compliance.ts:726`); unlike `file_report`, the labour tool exposes no `filedDay` override, so an agent cannot backdate a filing. This is correct for a compliance seam.
- **Fall-back schemas expose the argument**, verified in stage 1 (LC-1 context) — a native caller can send `filingId`.

## What is broken or missing now

- **A late filing is charged twice.** `fileLabourFiling` charges `penaltyCents` at filing time and `advanceLabourComplianceNight` recharges the same lateness window once per year (`src/farmbench/engine/labour-compliance.ts:230-248`). The seed-1 day-61 run showed two `fines` postings of 1500c each: the immediate one and a follow-up (stage 3). Total exposure for a very late filing is therefore 2 × cap (up to 90,000c on the minimum-wage report). The tool description says only "Late filings are priced immediately" (`compliance.ts:718-719`), so the second charge is undisclosed. Finding **LC-3**.
- **No filing gate, nudge or deadline in observation** — see stage 1 / **LC-1** and **LC-7**. An agent can hire and pay workers on day 1 without either filing; the engine only prices lateness after the due day, with no `REQUIRED_BEFORE` gate.
- **On-time filing has no upside.** A seed-1 365-day run that filed both reports on day 1 ended at exactly the no-op NAV (21,178,013 cents) with zero filing postings; compliance only avoids a future cost. See stage 7 / **LC-4**.

## Exact fixes

- Disclose both charges in the `file_labour_compliance` description at `src/farmbench/tools/registry/compliance.ts:718-719`: state that a late filing pays an immediate penalty plus one bounded follow-up on the next Night pass, and include `followUpPenaltyExpectedCents` in the success `data` at `:730-732`.
- If double-charging is not intended, make the follow-up a top-up to a single capped annual liability rather than a second full charge: in `src/farmbench/engine/labour-compliance.ts:230-234`, compute `max(0, followUp - record.penaltyCents)` against the already-charged `record.penaltyCents`, and keep `penalizedYears` as the once-per-year guard.
- Add the deadline/enabling-tool nudge described in stage 1 so the agent files before day 60/120 rather than discovering lateness after it is priced.

**Stage verdict:** exposed, reachable and functional; lateness is priced immediately and settled to the ledger, with correct duplicate/cap guards and an engine-owned filing date. The only defects are disclosure (LC-3) and observability (LC-1).
