# Stage 6 — Forage disaster aid

## Scope

Do `FORAGE_DISASTER_EVENTS`, `evaluateDisasterAid`, eligibility and payout settlement work end-to-end through the public tool surface?

## What the design says

- `lat.md/compliance-trade.md` (Finance, certification and program authority): read-side `get_disaster_aid_status` delegates to `disasterAidStatus`; neither posts a ledger entry or changes eligibility.
- `lat.md/tool-catalog.md` / `lat.md/tool-domains.md`: aid tools and their prerequisites.
- `lat.md/events-markets.md`: events are the eligibility anchor.

## What the code does

- `src/farmbench/engine/disaster-aid.ts#FORAGE_DISASTER_EVENTS` = `['drought','flood','winter_storm','forage_failure','heat_wave','cold_snap']`.
- `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid` — checks:
  - event linkage (`disasterEventActiveOnDay` → event must cover the claimed loss day and be a forage event),
  - 30-day notice (`claimNoticeMet(lossDay, filedDay, DISASTER_AID_NOTICE_DAYS)`),
  - document completeness (`feed_inventory` or `pasture_records`, plus `loss_evidence`),
  - state-backed filing agreement (`aidFilingFor`) — caller documents/loss/acres are verified against the persisted filing,
  - acreage validity (`farmAcreageForAid`), recovery cap (`acres * DISASTER_AID_MAX_RATE_CENTS`, 12,000 c/acre), pool remaining.
  - payment = `min(acres * rate, poolRemaining, remainingRecovery)`; due day = reported + 45-day lag (`DISASTER_AID_LAG_DAYS`).
- Filing: `file_disaster_aid_documents` (`src/farmbench/tools/registry/logistics.ts`) requires all `REQUIRED_AID_DOCUMENTS` (`feed_inventory`, `pasture_records`, `loss_evidence`), validates event coverage and acreage, then persists via `recordAidFiling`.
- Claim: `claim_disaster_aid` (`src/farmbench/tools/registry/disaster-aid.ts`) requires `file_acreage_report` + active crop insurance (`cropPolicyActiveFor`) via `disasterProgramPrerequisites`, dedupes per event/year (`disasterAidDedupeKey`), posts a **receivable** debit / `gov_payments` credit and schedules a `grant_payment` at the lag due day.
- Read-side: `get_disaster_aid_status` calls `disasterAidStatus`, which exposes filings, required documents, recovery cap, days to notice deadline and claimed state with `enablingTool: 'file_disaster_aid_documents'`.

## Probe evidence (fixed seed, full public-tool flow)

1. Day 5: `file_acreage_report` OK, `enroll_insurance` OK (sales closing day 15; enrolling at day 120 returns `DEADLINE_PASSED`).
2. Day 120: arm `drought`; `file_disaster_aid_documents` (eventId drought, lossDay 120, acres 10, all 3 documents) → `OK`.
3. `get_disaster_aid_status kind=feed` → 1 eligible event row, `enablingTool: file_disaster_aid_documents`.
4. `claim_disaster_aid kind=feed` without insurance → `DISASTER_PREREQUISITE_MISSING` naming `enroll_insurance`.
5. With insurance: `claim_disaster_aid` → `OK`, `paymentCents = 120_000` (10 ac × 12,000 c/ac), one ledger posting, one `scheduled` `grant_payment` due day 165 (45-day lag).
6. Second identical claim → denied (recovery cap / duplicate).
7. `evaluateDisasterAid` directly with mismatched documents → `UNVERIFIED_DOCUMENT` (state-backed filing wins over caller strings).

## What works

- The full filing → claim → receivable/scheduled payout loop is functional and state-verified.
- Caller-forged documents, acres or loss day are rejected.
- Recovery cap, pool, notice window and dedupe are enforced.
- Read-side status gives the agent the enabling tool and the notice deadline.

## What is broken or missing

1. **`severe_drought` cannot be claimed** (F1): not in `FORAGE_DISASTER_EVENTS`, so `file_disaster_aid_documents` returns `UNLINKED_EVENT` and `evaluateDisasterAid` returns `UNLINKED_EVENT`. The 10%-probability, 10-day drought pays nothing.
2. **Prerequisite timing trap:** the program demands active crop insurance, whose sales closing day is 15, plus a filed acreage report. A farmer who did not buy insurance in the first two weeks of the year can never claim forage aid for a later drought. This is consistent with real USDA rules but is not surfaced in the drought watch notice (which points at `get_herd_status`, not at `file_acreage_report`/`enroll_insurance`). Documentation/UX gap, not a mechanical error.
3. **Payment is a receivable, not cash:** the claim posts `receivables` and schedules settlement 45 days later. That is intended per the design, but the `get_herd_status`/finance readouts should ensure the agent sees the scheduled `grant_payment` (it does via `scheduled`).

## Fixes

- Add `'severe_drought'` to `FORAGE_DISASTER_EVENTS` and a shared drought-id set (F1).
- In `stagedEventNotices`, for drought-affected `livestock` events optionally append the aid prerequisite tools to the notice text or add a secondary `enablingTool` hint (`file_acreage_report`, `enroll_insurance`) so the agent learns the deadline before it passes.
- (Optional) expose `recoveryCapCents`, `dueDay` and `daysToNoticeDeadline` in `claim_disaster_aid` success data (partially present already).

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: works for the `drought` event; `severe_drought` excluded.
