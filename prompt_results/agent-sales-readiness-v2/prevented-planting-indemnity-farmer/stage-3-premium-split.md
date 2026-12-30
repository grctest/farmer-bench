# Stage 3 — Premium split

Do `insurancePremium` and `insuranceSubsidyCents` split the unsubsidised share from
published rates, and does the live enrollment/billing path actually use them?

## Docs anchor

- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` — "`INSURANCE_RATES`:
  coverage levels 0.5–0.85 pair gross base rates 0.04–0.105 with subsidies that fall 0.67→0.38,
  and `insurancePremium` charges liability × rate with the farmer paying the unsubsidised share".
- `lat.md/finance-night.md#Insurance and payroll` — "The ledger carries just the farmer-paid share
  — gross premium scaled by `(1 - subsidyPct)` — so the federal share never touches farm cash".
- `lat.md/information-programs.md#Insurance` — premium/subsidy derived from `RMA_CROP_PROFILES`.

## Source authority

- `src/farmbench/engine/insurance.ts#INSURANCE_RATES`, `#insurancePremium`.
- `src/farmbench/engine/insurance-engine.ts#insuranceSubsidyCents`,
  `#rmaInsurancePremiumCents`, `#createInsurancePolicy`.
- `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` — `enroll_insurance`.
- `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight`.
- `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`.

## What works

- `insurancePremium(coverageLevel, aph, projectedPriceCents, insuredAcres)` computes
  `liability = aph * coverageLevel * price/100 * acres`, `grossPremiumCents = round(liability * rate * 100)`
  and `farmerPaidPremiumCents = round(gross * (1 - subsidy))` from the published `INSURANCE_RATES` row.
  Pure, validated against an unsupported coverage level.
- `insuranceSubsidyCents(grossPremiumCents, subsidyPct)` returns `round(gross * (1 - subsidy))`
  clamped at 0 and validated (`0 ≤ subsidyPct ≤ 1`).
- `enroll_insurance` reads the subsidy share from the same `INSURANCE_RATES` table row for the
  chosen coverage (`0.48` at 80%) and stores it on the policy (`subsidyPct`), and returns it.

## What is broken or missing

1. **Two premium authorities disagree by ~2.4×.** `enroll_insurance` does not call
   `insurancePremium`; it calls `rmaInsurancePremiumCents(crop, coverage, acres)` from the
   calibrated RMA producer-premium table (`RMA_CROP_PROFILES`). For 20 acres of corn at 80%:
   - live RMA producer premium: `25,700` cents
   - `insurancePremium` helper: gross `118,198` cents, farmer-paid `61,463` cents

   `insurancePremium` has **zero internal callers** (only public-API re-export), so the doc's
   described split is not the split the agent is billed on. (finding F7, Low)
2. **The payable wall double-subsidises the premium.** `upcomingObligationItems` reports
   `insuranceSubsidyCents(policy.premiumCents, policy.subsidyPct)` = `13,364` while
   `insuranceBillingNight` charges `policy.premiumCents` = `25,700`. The billing code comments that
   `premiumCents` is already the producer-paid premium (F16-13) so applying the subsidy again is a
   bug; the wall still applies it. Probe: `get_upcoming_obligations` → `13364`;
   `insuranceBillingNight` at day 168 → cash `-25,700`. (finding F1, Medium)
3. **Billing never uses `insuranceSubsidyCents`.** The split the doc describes (`gross × (1−subsidy)`)
   is not applied anywhere in the cash path: `insuranceBillingNight` posts `policy.premiumCents`
   directly. The only consumer of `insuranceSubsidyCents` is the mis-reporting obligation wall.
4. **The stored `subsidyPct` is not derivable from the billed amount** — `get_insurance_status`
   reports `totalPremiumCents: 25700` (already net) next to `subsidyPct: 0.48`, so an agent that
   computes `25700 × (1−0.48)` gets the wrong number.

## Fixes

- Pick one authority. Because `RMA_CROP_PROFILES` stores *producer* premiums, make
  `upcomingObligationItems` report `policy.premiumCents` directly (drop `insuranceSubsidyCents`
  there) and correct the `finance-night.md` sentence; alternatively store gross and apply the
  split once at billing.
- Clearly mark `insurancePremium` as legacy/published-helper-only, or re-point it to the calibrated
  RMA table so the two cannot disagree.
