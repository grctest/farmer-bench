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
- **Fix assessment:** Valid as written for (a)/(b), but (a) alone is incomplete: the prospective indemnity at
  claim time is not the day-365 realized indemnity (`insuranceSettlementNight` recomputes from final harvest),
  so the cap can still be exceeded. `Improved fix:` implement (a) for the decision-time guard AND (c) - a
  settlement-time reconciliation that reduces the day-365 indemnity by any `disaster_recovery:*` already paid
  (or posts a receivable adjustment) - so the cap is authoritative on both sides. Regression: 1 acre (cap
  12,000c), claim day 200 for 1,000c aid, insurance would settle 11,500c on day 365 -> total recovery must
  stay <= 12,000c; a loss with no aid claim still pays the full indemnity.
- Re-verified: `insuredRecoveryCentsForEvent` still requires `policy.settledYear === yearIndex` (`src/farmbench/engine/disaster-aid.ts:165-191`) and settlement still runs only at day 365 Night (`src/farmbench/engine/finance/insurance-night.ts:131-140`, `settledCents` written at `:340-343`) (source-verified).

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
- Re-verified: `reportedDay` is still `numberArg(input, 'reportedDay', state.clock.day)` with no clock or filing comparison (`src/farmbench/tools/registry/disaster-aid.ts:112`), consumed directly by `claimNoticeMet` (`src/farmbench/engine/disaster-aid.ts:374-384`); `AidFiling` still has no reported-day field (`src/farmbench/engine/disaster-aid.ts:61-67`) (source-verified).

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
- **Correction (scope):** a re-file is *not* required to reset the cap. Because both the dedupe key and the
  recovery key embed the field (`src/farmbench/tools/registry/disaster-aid.ts:71-78`;
  `src/farmbench/engine/disaster-aid.ts:155-162`) while the cap is read per key (`:457-469`), a farm-level
  claim (`...:farm:Y`) followed directly by a field-level claim (`...:<field>:Y`) already sees
  `priorRecoveryCents = 0` for the field. The `recordAidFiling` last-write-wins overwrite
  (`src/farmbench/engine/disaster-aid.ts:88-108`) is a separate aggravation: it can change lossDay/acres
  after a claim, not the enabling step. Severity stays Medium (drain is bounded by the shared pool).
- Re-verified: `recordAidFiling` still filters the prior event+year row and slices to 24 (`src/farmbench/engine/disaster-aid.ts:94-103`); `disasterAidDedupeKey` still embeds the field (`src/farmbench/tools/registry/disaster-aid.ts:71-78`) (source-verified).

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
- **Fix assessment:** Valid. Feasible because `state.events` is append-only across years in `events.ts` (no
  year pruning), so searching the prior `yearIndex` for the event window works; also key the filing and the
  claim's filing lookup by that resolved year (`src/farmbench/engine/disaster-aid.ts:403` currently uses
  `state.clock.yearIndex`).
- Re-verified: `disasterEventActiveOnDay` still passes `state.clock.yearIndex` into `eventCoversLossDay` (`src/farmbench/engine/disaster-aid.ts:147-153`), and the event lookup filters on that year (`:127-130`) (source-verified).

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
- **Correction (aggravating detail):** `aidFilings` is not even declared on `ExtendedSystemsState`
  (`src/farmbench/engine/state/types.ts:219-332`); `disaster-aid.ts` writes it through an intersection cast
  (`src/farmbench/engine/disaster-aid.ts:69-73`), so the seam is invisible to the state model and to every
  invariant.
- Re-verified: `assertScheduledItems` still validates only `contractor_booking` and `input_delivery` (`src/farmbench/engine/state/invariants-extra.ts:710-757`), called from `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:163`); `aidFilings` still appears only in `engine/disaster-aid.ts` (source-verified).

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
- Re-verified: `dueDay: Math.min(365, input.reportedDay + DISASTER_AID_LAG_DAYS)` (`src/farmbench/engine/disaster-aid.ts:507`) and `dueYearIndex = state.clock.yearIndex + Math.floor((decision.dueDay - 1) / 365)` (`src/farmbench/tools/registry/disaster-aid.ts:266-268`) - the floor is always 0 for a clamped day, so the year never advances (source-verified).

### DA-7 - Filing list silently truncates to 24 entries

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** [[src/farmbench/engine/disaster-aid.ts#recordAidFiling]] (line 103)
- **Why:** `.slice(-24)` drops the oldest filing without a notice, while the event still has applications/dedupe rows.
- **Exact fix:** Evict only filings whose event/year is already claimed and emit a notice on eviction, or size the
  bound by events per year.
- **Positive regression:** filing the 25th event-year drops only a claimed record.
- **Negative regression:** <=24 filings are unchanged.
- Re-verified: `].slice(-24)` still bounds the filing list (`src/farmbench/engine/disaster-aid.ts:103`) (source-verified).

---

## New findings (enhancement pass)

### NEW-01 - `reportedDay` is accepted from the future and is never bounded by the clock day

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** [[src/farmbench/tools/registry/disaster-aid.ts#disasterAidToolEntries]] (line 112),
  [[src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid]] (lines 360-384),
  [[src/farmbench/engine/non-crop-insurance.ts#claimNoticeMet]] (lines 103-117),
  [[src/farmbench/tools/registry/logistics.ts#file_disaster_aid_documents]] (lines 2121-2125, 2157)
- **Why:** `reportedDay` is caller-supplied and only range-checked to 1..365 (`disaster-aid.ts:360-364`);
  `claimNoticeMet` rejects only `reportedDay < lossDay`. A claim can therefore be decided on a reporting day
  that has not happened yet (e.g., day 10 with `reportedDay: 200`), which sets the notice window and the
  45-day grant due day from an impossible date. Related: the filing tool accepts a `lossDay` later than the
  clock day whenever the (already active) event window covers it, because `eventCoversLossDay` computes a
  tick offset and never requires `day <= clock.day` (`disaster-aid.ts:121-144`); future events are not yet in
  `state.events`, so this is limited to an event that has already started. No cash is paid before the loss
  day because `dueDay = reportedDay + 45` with `reportedDay >= lossDay`.
- **Exact fix:** persist the clock day at filing (DA-2) and reject `reportedDay > state.clock.day`; also
  reject `lossDay > state.clock.day` in the filing tool and in `evaluateDisasterAid`.
- **Positive regression:** claim on day 10 with `reportedDay: 200` -> `VALIDATION_ERROR`; filing day 40 for a
  loss day 52 inside an active event -> `VALIDATION_ERROR` (loss has not occurred).
- **Negative regression:** a day-30 loss filed and claimed on day 35 still pays once; a day-30 loss reported
  on day 60 still returns `DEADLINE_PASSED`.

### NEW-02 - Scheduled `grant_payment` records the raw caller `acres`, not the verified acres that priced the payment

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** [[src/farmbench/tools/registry/disaster-aid.ts#disasterAidToolEntries]] (lines 137-141,
  287-299)
- **Why:** the decision prices `verifiedAcres = min(caller acres, filing acres, field acres)` and
  `amountCents` comes from that decision, but the scheduled item stores `quantity: acres` - the raw argument.
  When the caller passes more acres than the filing/field holds, the capped payment is paired with an
  uncapped quantity, so the persisted payment record disagrees with the authority that priced it.
- **Exact fix:** store `quantity: verifiedAcres` (or `decision`-derived acres) in the scheduled item.
- **Positive regression:** filing 100 acres, claim `acres: 500` -> payment capped at 100 acres and the
  scheduled `quantity` is 100.
- **Negative regression:** claim `acres` within the filing -> scheduled quantity equals the claim acres and
  the payment is unchanged.

---

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| DA-1 | Confirmed (High); fix improved - prospective indemnity alone is incomplete, add settlement reconciliation |
| DA-2 | Confirmed (Medium) |
| DA-3 | Corrected (Medium, scope): per-field recovery key alone resets the cap; re-file not required |
| DA-4 | Confirmed (Medium); fix feasible - events are retained across years |
| DA-5 | Confirmed (Medium); aggravated - `aidFilings` is undeclared in `ExtendedSystemsState` |
| DA-6 | Confirmed (Low) |
| DA-7 | Confirmed (Low) |
| NEW-01 | New (Low): future `reportedDay` accepted; no clock bound |
| NEW-02 | New (Low): scheduled `grant_payment.quantity` uses raw caller acres |

Counts: confirmed 6, corrected 1, invalidated 0, new 2. Verdict unchanged: Partially functional.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-DISASTER-DAYS` - Disaster notice window and loss day use the persisted clock. Source: `tools/registry/disaster-aid.ts; engine/disaster-aid.ts; tools/registry/logistics.ts`. Test: `tests/unit/tools/enh-disaster-notice-days.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
