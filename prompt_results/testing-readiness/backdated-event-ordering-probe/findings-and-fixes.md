# Findings and fixes

Ranked Critical / High / Medium / Low. Every finding is source-verified; none is runtime-probed (no dispatcher
probe authorized). Counts: **Critical 0, High 1, Medium 4, Low 2.**

---

## High

### DA-1 - Insurance/disaster no-stacking guard is unreachable for in-year claims

- **Severity:** High
- **Evidence class:** source-verified
- **File/symbol:** [[src/farmbench/engine/disaster-aid.ts#insuredRecoveryCentsForEvent]],
  [[src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight]]
- **Why:** The guard only counts policies with `settledYear === yearIndex`, but insurance settles on day 365 Night,
  after any `M/A/E` disaster claim. The same loss therefore collects full aid and a full indemnity.
- **Exact fix:** At claim time, compute the prospective indemnity for matching policies with
  `indemnityCentsFromPolicy` and subtract it from the recovery cap; or reduce the day-365 indemnity by
  `disaster_recovery:*` already paid; or reconcile after settlement.
- **Positive regression:** event loss covered by a policy, claimed on day 200 -> payment <= cap - prospective
  indemnity.
- **Negative regression:** same loss with no policy -> full aid payment; repeat claim -> `ALREADY_FILED`.

---

## Medium

### DA-2 - 30-day notice clock trusts caller-supplied `reportedDay`

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** [[src/farmbench/tools/registry/disaster-aid.ts#disasterAidToolEntries]] (line 112),
  [[src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid]] (lines 374-384)
- **Why:** `reportedDay` is an argument, never compared with `state.clock.day` or a persisted filing date, so a late
  filing can pass `reportedDay = lossDay + 1` and evade `LATE_NOTICE`.
- **Exact fix:** Persist `reportedDay` (clock day at filing) in `AidFiling` and evaluate the notice clock against it;
  reject a caller `reportedDay` that differs.
- **Positive regression:** file on day 340 for a day-300 loss -> `LATE_NOTICE`/`DEADLINE_PASSED`.
- **Negative regression:** file on day 310 for a day-300 loss -> pays once.

### DA-3 - Recovery cap bypassable by re-filing then claiming under a different `fieldId`

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** [[src/farmbench/engine/disaster-aid.ts#recordAidFiling]],
  [[src/farmbench/engine/disaster-aid.ts#disasterRecoveryKey]],
  [[src/farmbench/tools/registry/disaster-aid.ts#disasterAidDedupeKey]]
- **Why:** The filing is keyed event+year (no field) and is overwritten on re-file, while the dedupe and recovery keys
  embed the field. A farm-level claim followed by a re-file and a field-level claim resets the recovery cap.
- **Exact fix:** Bind the filing to the claimed field (or to a per-event aggregate recovery key), and make
  `recordAidFiling` reject a re-file that changes lossDay/acres after a claim exists.
- **Positive regression:** farm-level claim then field-A claim -> second returns `CLAIM_DENIED`
  (`RECOVERY_CAP_EXCEEDED`).
- **Negative regression:** two distinct events -> each pays independently.

### DA-4 - Late-but-honest filing across the year boundary is impossible

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** [[src/farmbench/engine/disaster-aid.ts#eventCoversLossDay]],
  [[src/farmbench/engine/disaster-aid.ts#disasterEventActiveOnDay]]
- **Why:** Event lookup always uses `state.clock.yearIndex`, so a prior-year loss reported within the 30-day window
  after rollover returns `UNLINKED_EVENT`.
- **Exact fix:** Resolve the loss day's absolute date and search the matching `yearIndex` (and the prior year when
  the day is in a previous crop year), and key the filing by that year.
- **Positive regression:** loss day 355, reported day 10 of the next year -> accepted, pays once.
- **Negative regression:** loss 60 days ago -> still `LATE_NOTICE`.

### DA-5 - `aidFilings` seam and `grant_payment` items have no invariant

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** [[src/farmbench/engine/state/invariants.ts#assertStateInvariants]],
  [[src/farmbench/engine/state/invariants-extra.ts#assertScheduledItems]]
- **Why:** `aidFilings` is only referenced in `engine/disaster-aid.ts`; no invariant checks acres/lossDay/duplicate
  event+year, and `assertScheduledItems` skips `grant_payment`. The invariants hub says a new optional seam needs a
  matching invariant or a documented exemption.
- **Exact fix:** Add `assertAidFilings` (acres in `(0, farmAcreage]`, lossDay 1..365, unique event+year, documents in
  the closed set) and validate `grant_payment` scheduled items (due day/year, positive amount, non-empty product).
- **Positive regression:** a filing with acres > farm acreage or lossDay 400 throws at the tick boundary.
- **Negative regression:** a valid filing and payment still pass.

---

## Low

### DA-6 - 45-day reimbursement lag collapses to year end

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** [[src/farmbench/tools/registry/disaster-aid.ts#disasterAidToolEntries]] (lines 266-268),
  [[src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid]] (line 507)
- **Why:** `dueDay = min(365, reportedDay + 45)` then `dueYearIndex` is recomputed from the clamped day, so a late
  claim is paid on day 365 and never rolls into the next year.
- **Exact fix:** Use absolute-day arithmetic (`yearIndex * 365 + day - 1 + 45`) and split back into year/day without
  clamping.
- **Positive regression:** claim on day 350 -> paid on day 30 of the next year.
- **Negative regression:** claim on day 10 -> paid day 55 same year.

### DA-7 - Filing list silently truncates to 24 entries

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** [[src/farmbench/engine/disaster-aid.ts#recordAidFiling]] (line 103)
- **Why:** `.slice(-24)` drops the oldest filing without a notice, while the event still has applications/dedupe rows.
- **Exact fix:** Evict only filings whose event/year is already claimed and emit a notice on eviction, or size the
  bound by events per year.
- **Positive regression:** filing the 25th event-year drops only a claimed record.
- **Negative regression:** <=24 filings are unchanged.
