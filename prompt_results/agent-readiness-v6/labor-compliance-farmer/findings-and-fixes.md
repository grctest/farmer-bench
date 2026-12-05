# 83 — Findings and fixes (ranked)

## F1 — High: unfiled-filing charge has two asymmetric authorities; total depends on seam existence and system order

- **Where:** `engine/labour-compliance.ts#advanceLabourComplianceNight`
  (`:355-463`, early return `:357`, marker+obligations `:401-428`) vs
  `engine/finance/payroll-night.ts#payrollPenaltyNight` unfiled loop
  (`:33-87`, marker only, no obligation, no obligations check).
  Consumer: `engine/labour-compliance.ts#fileLabourFiling` prior-charge
  credit (`:282-293`).
- **Defect (source-verified; supersedes prompt lead "different markers" —
  markers are now identical):**
  1. Seam-undefined farm: advance leg no-ops forever; payroll leg charges
     only the 2-day follow-up and writes no obligation.
  2. Later filing credits only `obligations`, so payroll-leg follow-up is
     charged again inside the full late penalty: day-90 minimum-wage total
     3,000+45,000=48,000c > 45,000c cap, while the filing discloses
     `annualLiabilityCents=45,000`.
  3. Finance-first ordering: marker from the follow-up-only charge blocks
     the advance leg's full late penalty — amount is order-dependent.
- **Fix (single authority):** delete the unfiled loop from
  `payrollPenaltyNight` (keep the payroll late-penalty leg `:97-160`), and
  remove the `compliance === undefined` early return in
  `advanceLabourComplianceNight` by synthesising an empty seam
  `{filings:[], ppe:[], obligations:[]}` (persist only when a charge/marker
  is written, to preserve byte-identical untouched runs). In
  `fileLabourFiling`, also credit any `labour_filing_unfiled` marker charge
  found in the ledger during a transition window (or backfill an obligation
  record in the payroll leg if it is retained). All three dedup reads
  (marker, obligations, filings) then live in one function.
- **Proposed regression (+):** seam-undefined state, day 61 Night through
  canonical `createStandardSystems` order ⇒ exactly one charge
  (1,500c minimum-wage), obligation + marker written; file day 62 ⇒ total
  cash penalty = full late penalty for 2 days + follow-up remainder ≤ cap,
  and equals disclosed `annualLiabilityCents` after the follow-up Night.
- **Proposed regression (−):** day 90 first filing on a seam-undefined farm
  with Nights run ⇒ total charged ≤ 45,000c cap (today 48,000c); running
  finance system alone first must not change the total (single authority).

## F2 — Medium: late-filed follow-up remainder subtracts only the filing penalty, ignoring prior obligation charges

- **Where:** `engine/labour-compliance.ts:379-382`
  (`labourFollowUpPenaltyCents(requirement) - record.penaltyCents`);
  disclosure at `:294-299`.
- **Defect:** with a prior obligation charge, eventual cash (Stage 3 worked
  example: 4,500c) falls short of the disclosed annual liability (6,000c);
  without prior charges it coincidentally matches. The subtraction should be
  against everything already charged for that filing-year.
- **Fix:** in `advanceLabourComplianceNight`, compute
  `alreadyCharged = record.penaltyCents + (obligations.find(filingId,year)?.chargedCents ?? 0)`
  and charge `max(0, followUp - alreadyCharged)` — or, cleaner, stamp the
  filing-time total (prior+penalty) onto the record at filing (`fileLabourFiling`
  already computes `annualLiabilityCents`) and subtract that.
- **Proposed regression (+):** obligation charged day 61 (1,500c), file
  day 62, Night ⇒ total penalties = 6,000c = disclosed liability.
- **Proposed regression (−):** file late with no prior obligation ⇒ Night
  follow-up unchanged from today (penalty + followUp, cap-bound).

## F3 — Medium: PPE quantity has no effect beyond presence; usefulQuantity discarded; top-up blocked at line cap

- **Where:** `engine/labour-compliance.ts#usablePPEQuantity` (`:167-170`),
  `#ppeHazardFactor` (`:173-184`), `#buyPPE` cap order (`:492-494`) +
  `usefulQuantity` (`:520`); handler
  `tools/registry/compliance.ts:888-894`.
- **Defect:** 1 usable unit ⇒ full min-profile factor for all heads and the
  owner; extra units inert; stock never depletes. Handler returns only
  `costCents`, hiding waste. At 12 stock lines, topping up an existing line
  is refused (`RECORD_CAP_EXCEEDED`) because the length check precedes the
  merge lookup.
- **Fix:** scale by coverage: `factor = 1 - (1 - profile.hazardFactor) * min(1, usable/heads)`
  per profile, taking the strongest covered profile (keep the 0.2 floor in
  `safetyIncidentRate`). Return `{costCents, usefulQuantity, stockQuantity}`
  from the `buy_ppe` handler. Move the line-cap check after the existing-line
  lookup (reject only when adding a 13th distinct line).
- **Proposed regression (+):** 10 employed hands, 1 respirator (0.5):
  factor = 1−0.5*0.1 = 0.95 (not 0.5); 10 respirators ⇒ 0.5. Owner-only farm
  with 1 unit ⇒ full profile factor (heads floored at 1).
- **Proposed regression (−):** quantity 0/fractional still
  `VALIDATION_ERROR` with no posting; 12 distinct lines + top-up of an
  existing line succeeds, 13th distinct line refused.

## F4 — Low: liability previews ignore prior charges and show follow-ups that cannot occur

- **Where:** `tools/registry/compliance.ts:916-927`
  (`liabilityPreviews`); engine `labourFilingAnnualLiabilityCents`
  (`engine/labour-compliance.ts:233-244`) has no prior-charge parameter.
- **Fix:** pass the existing obligation `chargedCents` into the preview
  computation (subtract, floor 0) and emit `followUpCents: 0` when
  `lateDays===0` or already filed this year.
- **Proposed regression (+):** after a day-61 obligation charge, day-62
  preview annual liability equals the F2-corrected eventual total.
- **Proposed regression (−):** before due day, preview shows penalty 0 /
  follow-up 0 (today follow-up is shown as 3,000–4,000c).

## F5 — Low: filing result omits record identity; `buy_ppe` fractional quantity reaches engine

- **Where:** `tools/registry/compliance.ts:856-866,888-894`.
- **Fix:** include `recordId` (`LABOURFILING-<year>-<filingId>`), `filedDay`,
  `lateDays` in filing data; include stock/useful quantity in PPE data (F3).
  Optionally add shared-schema integer typing for `quantity` so fractional
  values fail at `validateToolArgs` instead of the engine (either way is
  non-destructive today).
- **Regressions:** (+): filing result contains record id matching persisted
  filing. (−): `quantity:1.5` still leaves state byte-identical.

## Confirmed-clean areas (no finding)

- Caller cannot backdate filings or invent exemptions (Stages 2/6).
- Payroll partials, withholding, premium, and incremental late penalty are
  once-only and persisted-state-bounded (Stage 5).
- PPE injury effect is live for workers, owner, and machinery (Stage 4).
