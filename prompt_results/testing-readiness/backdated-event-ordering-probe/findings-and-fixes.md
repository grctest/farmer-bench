# Findings and fixes

Ranked by severity. Counts: **Critical 0, High 0, Medium 2, Low 4.**

All findings are `source-verified`; no runtime probe was run.

---

## MED-1: The recovery cap is per field while the filing is per event, so one event can recover its cap once per field

- Severity: Medium
- Evidence class: source-verified
- File/symbol:
  `src/farmbench/engine/disaster-aid.ts#disasterRecoveryKey:162-168`;
  `#disasterRecoveryPaidCents:199-217`; `#evaluateDisasterAid:475-507`;
  `src/farmbench/tools/registry/disaster-aid.ts#disasterAidDedupeKey:72-79` and claim path `:250-263`
- Why: the filing is keyed by `(eventId, yearIndex)` only (`aidFilingFor:78-87`), but the recovery key includes `fieldId` and the dedupe key includes the field too. A single filed loss can therefore be claimed on field A, then on field B, each with `priorRecoveryCents = 0` for its own key and each capped at `acres * maxRate`. Only the shared programme pool bounds the total. The `acres` used for each claim is `min(caller, filing.acres, field.acres)` (registry `:141-145`), which does not sum the per-field claims back against the filing.
- Exact fix: enforce the cap at the event level (sum every `disaster_recovery:<event>:*:<year>` entry plus settled insurance before paying), or require the per-field claims to sum to `filing.acres`, and record the field on the filing so one loss maps to one field allocation.
- Positive regression scenario: two claims for one filed event on two fields pay at most one event cap in total.
- Negative regression scenario: a single-field claim is unchanged.

---

## MED-2: Insurance settled after an aid claim is never reconciled into the shared recovery cap

- Severity: Medium
- Evidence class: source-verified
- File/symbol:
  `src/farmbench/engine/disaster-aid.ts#insuredRecoveryCentsForEvent:171-197`;
  `#evaluateDisasterAid:475-507`;
  `src/farmbench/engine/finance-system.ts#createFinanceSystem:176`;
  `src/farmbench/engine/finance/insurance-night.ts` (`insuranceSettlementNight`)
- Why: the cap check reads only policies already `settledYear`/`claimYearIndex` for the year. Crop insurance settles on day 365, after most aid claims; the settlement pass never looks at the aid recovery key. Aid-then-indemnity can therefore exceed the shared cap, while indemnity-then-aid is capped.
- Exact fix: when the indemnity settles, read `disasterRecoveryPaidCents` for the event/field/year and clamp the indemnity (or book an offsetting receivable) - or defer aid payment until after the insurance settlement for the year; alternatively record the aid claim as a contingent recovery that the settlement subtracts.
- Positive regression scenario: aid claimed on day 100 plus the day-365 indemnity never exceed the event cap.
- Negative regression scenario: an uninsured loss still pays aid normally.

---

## LOW-1: Re-filing replaces the persisted filing and resets the filed day instead of deduping

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/disaster-aid.ts#recordAidFiling:90-114`; `src/farmbench/tools/registry/logistics.ts:2218-2233`
- Why: `recordAidFiling` filters out the previous entry for the same `(eventId, yearIndex)` and appends the new one, and the tool always sets `filedDay = clock.day`. A second filing returns `OK`, rewrites loss day/acres/documents, and moves the filed day later - which can turn a timely claim into `LATE_NOTICE` and changes the basis the claim verifies against. This contradicts the FSA convention documented in `lat.md/information-programs.md:35` ("re-filing retains the earliest persisted filing day").
- Exact fix: keep the earliest filing (return a dedupe envelope) or reject a re-file with the existing filing's details; if an update is wanted, keep `filedDay` from the original and expose an explicit amendment path.
- Positive regression scenario: a re-file after day 40 leaves the original day-5 filed day and the claim stays timely.
- Negative regression scenario: a first filing is recorded exactly as today.

---

## LOW-2: Filings and event-coverage checks key on the catalog event id, not the unique event row

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/disaster-aid.ts#aidFilingFor:78-87`; `#eventCoversLossDay:127-150`; `src/farmbench/engine/events.ts:836-846` (event `id` includes day/phase, `eventId` is the catalog id)
- Why: two occurrences of the same event type in one year share one filing slot and one recovery key, and `find` always returns the first matching row. A genuine loss during the second occurrence is `UNLINKED_EVENT`, and a re-file can anchor a loss day to the first occurrence's window.
- Exact fix: key filings and coverage checks on the unique event `id` (`EV-...`), keeping `eventId` as the catalog type for display and programme mapping.
- Positive regression scenario: a loss in the second drought of the year files and claims against that occurrence.
- Negative regression scenario: a single occurrence behaves identically.

---

## LOW-3: Event expiry is inclusive in the aid coverage check but exclusive everywhere else

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/disaster-aid.ts#eventCoversLossDay:143-149`; compare `src/farmbench/engine/events.ts:468`, `1210-1211`, `1443-1444`
- Why: `expiresAtTick >= dayStart` accepts a loss on the first day after expiry, while the engine's active-event checks use `clock.ticks < event.expiresAtTick`. The same event is active for aid one tick longer than for every other system.
- Exact fix: use `event.expiresAtTick > dayStart` and decide the start bound explicitly (`event.startTick < dayStart + PHASES_PER_DAY`).
- Positive regression scenario: a loss day starting exactly at the expiry tick is `UNLINKED_EVENT`.
- Negative regression scenario: a loss day inside the window is still covered.

---

## LOW-4: `get_disaster_aid_status` hides a filed loss once the event expires

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/disaster-aid.ts#disasterAidStatus:255-322` (filter at 271-277)
- Why: the status rows require the event to be active on *today's* day, not on the filing's loss day. Claiming after the event window is allowed by `evaluateDisasterAid` (it checks the loss day only), but the readout the tool tells the agent to use (`enablingTool`) no longer lists the event, so the claimable filing becomes invisible.
- Exact fix: list events for which a filing exists and the loss day was covered, and use the filing's loss day for `daysToNoticeDeadline` (already done at 302-305) rather than today's activity.
- Positive regression scenario: after the event expires, a filed claim is still listed with its cap and remaining days.
- Negative regression scenario: an unfiled expired event is not listed.

## Notes (not counted)

- `recordAidFiling` truncates the filing array to the last 24 (`disaster-aid.ts:100-109`), so the oldest filing can silently disappear while its claim remains recorded in `applications`/`funds`.
- `claim_disaster_aid` evaluates the claim before checking the acreage/insurance prerequisites (`registry/disaster-aid.ts:166-249`); the decision is not applied, but pool/cap numbers are computed and returned in some rejection envelopes.
- The extended-program path (`registry/programs.ts:566-740`) computes its cap from caller-supplied acres when no filing exists, which can inflate the cap - outside this probe's filing-order scope but the same recovery seam.
