# Findings and fixes - prevented-planting indemnity

All findings are **source-verified**; no dispatcher probe was run.

## F-69-1 - Prevented planting pays without proving the acres were unplanted

- **Severity:** Critical (money mint)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/insurance.ts:602` (`claim_prevented_planting`),
  `src/farmbench/engine/insurance-engine.ts:447` (`settleDuePreventedPlanting`)
- **Why it matters:** the handler validates policy, active event, coverage start, acreage report and
  acres <= filed/insured. It never checks that the claimed acres have no crop stand and were not
  harvested, and settlement pays the scheduled amount unconditionally. An agent can plant and
  harvest the same acres and still collect a full prevented-planting indemnity, and the year-end
  crop indemnity is a separate path. That is a straight cash mint.
- **Re-verified:** `src/farmbench/tools/registry/insurance.ts:602-746` still has no crop-stand or
  harvest-log check; `src/farmbench/engine/insurance-engine.ts:447-550` pays `item.amountCents`
  unconditionally (source-verified).
- **Fix:** in the handler, require each claimed acre to be unplanted for the year (no `cropStand`
  on the fields and no `harvestLog` entries for the crop/acres) and persist the claimed acres so
  the cap is cumulative. In settlement, re-check the persisted claim still resolves to unplanted
  acres before posting; otherwise drop it with a specific notice.
- **Regression scenarios:**
  - Positive: acres with no stand and no harvest log, one active flood event -> exactly one
    `PREVENTED_PLANTING_PAID` posting.
  - Negative: plant and harvest the crop, then claim prevented planting on those acres -> refused,
    zero cash movement.

## F-69-2 - Dedupe is per event, so multiple events re-pay the same acres

- **Severity:** High (economically exploitable)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/insurance-engine.ts:438` (`preventedPlantingClaimKey`),
  `src/farmbench/tools/registry/insurance.ts:692`
- **Why it matters:** the claim key includes `eventId`. Two eligible events in one year (`flood`
  then `drought`) each get a full indemnity for the same acres, up to the insured/filed cap each
  time. RMA prevented planting is one coverage per crop year.
- **Re-verified:** `preventedPlantingClaimKey` still interpolates `eventId`
  (`insurance-engine.ts:438-444`); the handler's only guards are the per-event claim key and the
  per-item id (`insurance.ts:691-706`); the paid marker is still `pp_paid:<policy>-<event>-<year>`
  (`insurance-engine.ts:425-430`) (source-verified).
- **Fix:** track claimed acres per policy/year and cap the sum at filed/insured acres, or key the
  paid marker on `policyId + yearIndex`.
- **Improved fix:** this and `F-69-1` need one shared per-policy-year claimed-acres ledger (keyed
  `pp_claimed:<policyId>:<yearIndex>`, storing acres and the event ids that consumed them), checked
  and incremented in the handler and re-read at settlement. Do not simply re-key `pp_paid` on
  `policyId + yearIndex`: existing saves already hold `pp_claim:`/`pp_paid:` keys, so a migration
  must map them or accept one re-pay on old saves. See also `NEW-02` (the same ledger must be
  shared across policies on one acreage report).
- **Regression scenarios:**
  - Positive: one event -> pays once.
  - Negative: file flood then drought on the same acres -> second claim pays zero (or only the
    unclaimed acre remainder).

## F-69-3 - `aphYieldFromHistory` has no live caller

- **Severity:** Medium (advertised authority dead)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/insurance-engine.ts:317`; enrollment at
  `src/farmbench/tools/registry/insurance.ts:304`
- **Why it matters:** APH is a fixed catalog constant; documented history averaging/backfill never
  runs, and there is no persisted history to inspect. `lat.md/enterprise-economics.md:31` still
  advertises "yield history drives guarantees".
- **Re-verified:** definition at `insurance-engine.ts:317`; a grep for `aphYieldFromHistory` over
  `src/farmbench` returns only that definition, and enrollment still writes
  `aph: profile.aphBuPerAcre` (`insurance.ts:304`) (source-verified).
- **Fix:** derive APH from persisted harvest history at enrollment and persist the years used.
- **Regression scenarios:**
  - Positive: a 6-year history averages the documented years.
  - Negative: a forged `aph` argument leaves premium and guarantee unchanged.

## F-69-4 - Final planting day and Dec 10 cutoff are not enforced on claims

- **Severity:** Medium (material compliance gap)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/calibrated-finance.ts:241` (`rmaFinalPlantingDay`),
  `:259` (`rmaClaimTimeliness`); handler `src/farmbench/tools/registry/insurance.ts:602`
- **Why it matters:** `finalPlantingDay` is stored and echoed but never checked, and timeliness is
  only applied to crop-loss reports. A prevented-planting claim filed after the final planting
  date (or after the Dec 10 cutoff) still pays.
- **Re-verified:** `rmaClaimTimeliness` (`calibrated-finance.ts:259-276`) has a single caller,
  `reportCropLossNotice` (`insurance-engine.ts:827`); the prevented-planting handler echoes
  `finalPlantingDay` (`insurance.ts:738`) but never compares it, and never reads
  `RMA_DEADLINES.dec10CutoffDay` (source-verified).
- **Fix:** reject claims after the crop's final planting day and after `RMA_DEADLINES.dec10CutoffDay`,
  using the same reason codes as the crop-loss path.
- **Improved fix:** the final planting day is normally the day prevented-planting eligibility
  begins, not the last day a claim may be filed, so a blanket "reject after finalPlantingDay"
  could make every honest claim late. At minimum call
  `rmaClaimTimeliness({ lossDay: eventStart.day, reportedDay: clock.day })` (72-hour notice and
  Dec 10 hard cutoff) before scheduling. Whether `finalPlantingDay` is a lower bound (claim only
  after the crop could no longer be planted) or an upper bound needs a product decision; the
  source only proves the gate is absent, not its direction. If it is a lower bound, also require
  the event to still be active at/after that day.
- **Regression scenarios:**
  - Positive: eligible event, claim filed within 72 hours and before Dec 10 -> accepted.
  - Negative: claim filed after the Dec 10 cutoff -> `INSURANCE_CLAIM_LATE`/`VALIDATION_ERROR`, no
    scheduled item. Second negative (once the direction is decided): claim on the wrong side of
    the final planting day -> refused with a specific reason.

## F-69-5 - `insurancePremium` is a published calculator with no internal caller

- **Severity:** Medium (misleading surface)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/insurance.ts:22`; only export reference
  `src/farmbench/public/engine.ts:568`
- **Why it matters:** the documented premium/subsidy split is not the one used by enrollment
  (`rmaInsurancePremiumCents`) or billing (`insuranceSubsidyCents`). Two authorities can drift.
- **Re-verified:** defined at `engine/insurance.ts:22`; the only references are re-exports in
  `public/engine.ts:568` and `public/engine-finance.ts:86` (the original named only the first),
  and `insuranceSubsidyCents` has two live consumers, `finance/insurance-night.ts:75` and
  `finance/obligations-night.ts:159` (source-verified).
- **Fix:** route enrollment through `insurancePremium`, or delete it and update the docs.
- **Regression scenarios:**
  - Positive: the helper's farmer-paid share equals the share billed by Night.
  - Negative: changing `INSURANCE_RATES` changes both the quote and the bill together.

## F-69-6 - Enrollment hard-codes a 48% subsidy instead of the coverage ladder

- **Severity:** Low (localized authority drift)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/insurance.ts:306`; ladder
  `src/farmbench/engine/insurance.ts:9`
- **Why it matters:** the reported subsidy can disagree with the published rate for the chosen
  coverage level: 0.48 matches only the 80% row; 65/75/85 report 0.59/0.55/0.38 in
  `INSURANCE_RATES` (`engine/insurance.ts:13-17`).
- **Re-verified:** `subsidyPct: 0.48` is still the literal at `insurance.ts:306`
  (source-verified).
- **Fix:** set `subsidyPct` from the matching `INSURANCE_RATES` row.
- **Regression scenarios:**
  - Positive: 85% coverage reports the 38% subsidy.
  - Negative: a caller-supplied `subsidyPct` is ignored and echoed.

## New findings (enhancement pass)

## NEW-01 - The prevented-planting notice is unfilable, unchecked and never forfeits payment

- **Severity:** Medium (material compliance gap)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/compliance-system.ts:74-80` (`prevented_planting_notice`
  requirement), `src/farmbench/engine/compliance-system.ts:145-157` (`scheduledComplianceDueDay`),
  `src/farmbench/engine/compliance.ts:332-345` (Night sweeper), `src/farmbench/tools/registry/insurance.ts:602-746`
  (claim handler)
- **Why it matters:** the compliance catalog publishes a prevented-planting notice with
  `missedOutcome: 'programme_payment_forfeited'`, but it has no `dueDay` and no
  `dueDaysAfterApplication`. Filing it through `file_report` calls `scheduledComplianceDueDay`,
  which throws ("dynamic filings need a due-days-after-application rule") and is returned as
  `VALIDATION_ERROR` (`compliance.ts:511-522`); the Night sweeper skips a missing filing with no
  due day (`compliance.ts:345`); and `claim_prevented_planting` never checks the filing. The
  notice is therefore impossible to file, never penalised and never forfeits the indemnity.
- **Fix:** give the notice a due rule tied to the planting-failure event (e.g.
  `dueDaysAfterApplication`), require `complianceFiledDay(applications, 'prevented_planting_notice', yearIndex)`
  in the claim handler, and apply the `programme_payment_forfeited` outcome in
  `settleDuePreventedPlanting` when it is missing or late.
- **Regression scenarios:**
  - Positive: notice filed and claim filed -> one `PREVENTED_PLANTING_PAID` posting.
  - Negative: claim without the notice -> refused, zero cash movement; late notice -> forfeiture
    applied once, not per settlement pass.

## NEW-02 - Multiple policies on the same crop/acreage report each pay a full indemnity

- **Severity:** Critical (money mint)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/insurance.ts:279-327` (enrollment accepts any number
  of policies; only `policyId` uniqueness is checked at `:282-292`), `:654-676` (each policy is
  capped at the same `filedAcreageFor` report and its own `insuredAcres`),
  `src/farmbench/engine/state/invariants-insurance.ts:15-23` (invariant enforces only unique
  policy ids)
- **Why it matters:** an agent can enroll `POL-1` and `POL-2` for the same crop, each with
  `insuredAcres` equal to the filed acreage. One active event then pays a full indemnity per
  policy on the same acres (`policyId` is part of the claim key at `insurance-engine.ts:438-444`,
  so dedupe cannot stop it).
  At 80% corn the indemnity is roughly `205 x 0.8 x 462 x 0.55` cents/acre versus a 1,285
  cents/acre premium, so each extra policy is a large net mint.
- **Fix:** enforce one active crop policy per crop/year (or allocate the filed acres across the
  policies and cap the sum), and include this in the same claimed-acres ledger proposed for
  `F-69-1`/`F-69-2`.
- **Regression scenarios:**
  - Positive: a second policy for the same crop/year is refused (or shares the acreage cap).
  - Negative: two policies and one event -> total indemnity <= one policy's cap and <= filed
    acres.

## NEW-03 - Prevented planting ignores coverage-voiding compliance that year-end settlement enforces

- **Severity:** Medium (material compliance gap)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/insurance-engine.ts:916-935`
  (`coverageVoidForFilings`), sole caller `src/farmbench/engine/finance/insurance-night.ts:277-281`;
  prevented-planting handler `src/farmbench/tools/registry/insurance.ts:654-665`
- **Why it matters:** a late or missing acreage report or sales-closing filing voids crop coverage
  at year-end settlement, but the prevented-planting path only checks that an acreage report
  exists (`filedAcreageFor(...) !== null`). An agent can file the acreage report late and still
  collect a full prevented-planting indemnity that the crop-loss path would deny.
- **Fix:** call `coverageVoidForFilings(state.programsState?.applications ?? [], yearIndex)` in
  the handler before scheduling (and again in settlement) and refuse with
  `INSURANCE_COVERAGE_VOID` and the reasons list.
- **Regression scenarios:**
  - Positive: timely acreage report -> claim pays.
  - Negative: acreage report filed after day 137 -> claim refused, no scheduled item; a scheduled
    item whose coverage became void before settlement is dropped with a notice.

## Enhancement pass summary

| ID | Disposition | Evidence |
| --- | --- | --- |
| F-69-1 | Confirmed (Critical) | `insurance.ts:602-746`; `insurance-engine.ts:447-550` |
| F-69-2 | Confirmed (High) | `insurance-engine.ts:438-444`, `:425-430`; `insurance.ts:691-706` |
| F-69-3 | Confirmed (Medium) | `insurance-engine.ts:317`; grep shows no caller |
| F-69-4 | Confirmed (Medium) | `calibrated-finance.ts:259-276`; only caller `insurance-engine.ts:827` |
| F-69-5 | Confirmed (Medium) | `engine/insurance.ts:22`; two public re-exports, no internal caller |
| F-69-6 | Confirmed (Low) | `insurance.ts:306`; `engine/insurance.ts:9-18` |
| NEW-01 | New (Medium) | `compliance-system.ts:74-80`, `:145-157`; `compliance.ts:332-345` |
| NEW-02 | New (Critical) | `insurance.ts:279-327`, `:654-676`; `invariants-insurance.ts:15-23` |
| NEW-03 | New (Medium) | `insurance-engine.ts:916-935`; `insurance-night.ts:277-281` |

Counts: confirmed 6, corrected 0, invalidated 0, superseded 0, needs-runtime 0, new 3. All
evidence is source-verified; runtime not re-probed.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-PP-GATE` - Prevented planting requires unplanted/unharvested acres, capped and re-checked. Source: `tools/registry/insurance.ts; engine/insurance-engine.ts`. Test: `tests/unit/engine/enh-prevented-planting.test.ts`.
- `FIX-DISASTER-DAYS` - Disaster notice window and loss day use the persisted clock. Source: `tools/registry/disaster-aid.ts; engine/disaster-aid.ts; tools/registry/logistics.ts`. Test: `tests/unit/tools/enh-disaster-notice-days.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
