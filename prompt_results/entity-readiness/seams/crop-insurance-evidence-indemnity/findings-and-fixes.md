# Findings and fixes

Seed 42, current ruleset, "standard diversified farm", 365-day horizon.
Evidence is source-only; runtime behaviour is not re-probed.
Counts: Critical 0 - High 1 - Medium 1 - Low 2.

---

## F1 (High) - Prevented planting and crop loss share no claim identity: PP acres stay in the indemnity base, so small PP shares pay twice and large ones trip the fraud penalty

- Evidence: **source-verified**.
- Location: `src/farmbench/engine/finance/insurance-night.ts:192-247` (fraud
  branch), `:268-270` and `:342-356` (indemnity and stamp),
  `src/farmbench/engine/insurance-engine.ts:383-411` (indemnity over
  `insuredAcres`), `:681-827` (PP settlement, no `settledYear` read/write),
  `src/farmbench/tools/registry/insurance.ts:843-940` (PP acre pools).
- Why it matters: the crop-loss indemnity multiplies the yield shortfall by
  `policy.insuredAcres`, and `plantedAcres` counts only stands and harvests.
  Acres already indemnified by prevented planting therefore remain in the base
  (double payment when the PP share is at most 5%), and when the PP share
  exceeds 5% the fraud branch denies the indemnity and posts a 25%-of-premium
  fine on a lawful PP claim. The PP path stamps only `pp_paid` markers, never
  `settledYear`, and the crop-loss path never reads the PP markers; the day-365
  settlement also runs before the settlement sweep that pays PP
  (`finance-system.ts:176` then `:195`), so both can pay in one Night.
- Exact fix: give both paths one claim identity per policy-year - e.g. have
  `settleDuePreventedPlanting` consume a shared `pp_claimed` acre marker and
  have `insuranceSettlementNight` subtract PP acres from the insured-acre base
  (and from the fraud test) before computing the indemnity - or stamp
  `settledYear`/`settledCents` on the policy for PP as well and skip a policy
  already settled by either path.
- Positive regression: file and settle PP for 50 of 100 acres, then run the
  day-365 settlement -> the indemnity uses the 50 planted acres (or is netted)
  and no fraud fine is posted; the total paid equals one indemnity for the
  planted acres.
- Negative regression: a policy with PP on unplanted acres and a genuine
  shortfall on other acres still pays the shortfall difference without
  double-counting the PP acres; a policy with no PP claim is unchanged.

---

## F2 (Medium) - Prevented-planting payout does not re-check coverage-void or policy status at settlement

- Evidence: **source-verified**.
- Location: `src/farmbench/engine/insurance-engine.ts:681-827`, compared with
  `src/farmbench/engine/finance/insurance-night.ts:260-309`.
- Why it matters: the crop-loss path withholds indemnity when
  `coverageVoidForFilings` reports a late or missing acreage report/sales
  closing, and skips a cancelled policy. The PP settler pays the scheduled item
  without either check, so a policy that became void after filing, or one
  cancelled before filing, can still be paid.
- Exact fix: at the top of the PP due loop, call
  `coverageVoidForFilings(state.programsState?.applications ?? [], clock.yearIndex)`
  and drop the item with an `INSURANCE_COVERAGE_VOID` notice when voided; also
  skip when the owning policy is `cancelled`. Reuse the crop-loss denial notice
  helper so observation is identical.
- Positive regression: valid filings -> PP posts once.
- Negative regression: file PP then leave the acreage report unfiled or late
  -> the item is dropped with a denial notice and no cash posts.

---

## F3 (Low) - `cropClaimReadiness` accepts a caller-supplied document boolean and a caller-attested policy flag

- Evidence: **source-verified**.
- Location: `src/farmbench/engine/insurance-engine.ts:1160-1186`, `:1095-1141`.
- Why it matters: `documentsFiled` is optional and only blocks when explicitly
  `false`, and `policy.claimDocumentsComplete` is whatever the caller passed to
  `reportCropLossNotice`. The current callers pass a state-derived value
  (`insurance-night.ts:310-316`, `tools/registry/insurance.ts:605-630`), so this
  is latent, but a future caller that omits the argument would accept a caller
  attestation as evidence.
- Exact fix: make `documentsFiled` a required argument (or default it to the
  persisted document read) and drop `claimDocumentsComplete` from the readiness
  predicate in favour of the derived check.
- Positive regression: a policy with a claim but no filed documents is not
  ready even when `claimDocumentsComplete` is true.
- Negative regression: filed documents plus a cleared hold is ready.

---

## F4 (Low) - Any planted acre of the crop anywhere drops the entire prevented-planting item

- Evidence: **source-verified**.
- Location: `src/farmbench/engine/insurance-engine.ts:660-700`, `:728-760`.
- Why it matters: `preventedPlantingAcresBlock` returns `CROP_PLANTED` when any
  stand of that crop exists, and settlement then drops the whole item rather
  than only the claimed acres. A farm that plants the same crop on another
  field after filing loses the whole PP payment, which is fail-closed but
  over-broad and inconsistent with the per-claim acre marker.
- Exact fix: compare the stand/harvest acres against the persisted claimed
  acres (`preventedPlantingAcresKey`) and drop or reduce only the overlapping
  share, or scope the check to the PP acres' fields.
- Positive regression: PP on 40 acres plus a 10-acre stand elsewhere still pays
  for 30 (or all 40) instead of dropping the item.
- Negative regression: a stand on the claimed acres still drops the item.

---

## Summary

| id | severity | disposition |
|---|---|---|
| F1 | High | confirmed: no shared policy-year identity between PP and crop loss |
| F2 | Medium | confirmed: PP settlement skips coverage-void/status gates |
| F3 | Low | confirmed latent: caller boolean in readiness |
| F4 | Low | new in this run: over-broad planted-acres block |

All findings are source-verified; none is runtime-probed. No source, test,
catalog, configuration or `lat.md/` file was modified.
