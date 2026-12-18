# Stage 6 - Certification gates

**Question:** does a missing certification block the channel through the dispatcher, citing the
enabling tool?

**Verdict: it blocks, but it does not cite the enabling tool, and the gate and the premium
disagree about crop scope.** The underlying certification loop is real and reachable in one
season.

## What works

- `sell_direct` refuses `food_hub` sales when `channel.requires_certification` is not in
  `activeCertifications`, with `CERTIFICATION_REQUIRED` and `{channel, required}`
  (`src/farmbench/tools/registry/market-channels.ts`, lines 556-579).
- `apply_certification` (`src/farmbench/tools/registry/certification.ts`, lines 83-253) enrols a
  program, charges a real fee (`fee_cents_per_acre x acres`) and persists the application.
  `local_csa` has `transition_years: 0` (`src/farmbench/catalog/data/certifications/
  certifications.json`, lines 100-122), so it is certified immediately.
- The premium is resolved by `resolveCertificationSale` -> `certificationPremiumPct`
  (`src/farmbench/engine/certifications.ts`, lines 1039+ and 275-334) and multiplied into the
  sale price (`market-channels.ts:1179-1191, 1242-1244`). `local_csa` is filtered to the outlet
  that declares it (lines 307-315, 1074-1082).
- **play-probe (seed 1):** before certification `sell_direct food_hub corn` returned
  `CERTIFICATION_REQUIRED {"channel":"food_hub","required":"local_csa"}`; after
  `apply_certification local_csa` (8,000 c for 10 acres) `get_market_channels` showed
  `food_hub.gateSatisfied: true` and the sale reached inventory (`INSUFFICIENT_INVENTORY`).

## What is broken

1. **The refusal names no enabling tool.**
   `CERTIFICATION_REQUIRED` data is only `{channel, required}` - no `enablingTool`. The
   readout is no better: `get_market_channels` says `enablingTool: 'sell_direct'` on a row whose
   `gateSatisfied` is false (`src/farmbench/tools/registry/quotes.ts`, lines 354-356). A
   text-only agent is told to use the tool it just failed. The repo's own enabling-tool baseline
   records this debt: `scripts/enabling-tools-baseline.json` line 256,
   `"src/farmbench/tools/registry/market-channels.ts#CERTIFICATION_REQUIRED": 1`.
2. **Gate crop scope disagrees with premium crop scope.** The gate only checks that *some*
   active certification has the required id (lines 564-569). `local_csa` covers pumpkin,
   potato, sunflower, corn, soybean, dry_bean, alfalfa, cover_mix and canola, while `food_hub`
   also accepts oats and barley. **play-probe (seed 1):** with `local_csa` active, `sell_direct
   food_hub oats` passed the gate (`INSUFFICIENT_INVENTORY`), but `certificationPremiumPct`
   would filter `local_csa` out for oats (`certificationCoversCrop`) and pay 0% certification
   premium - the gate opens a channel that pays none of its certification premium.
3. **The premium is acreage-prorated by an arbitrary sale unit.**
   `certificationPremiumPct` scales by `min(1, application.acres / saleUnits)` (lines 322-331),
   mixing acres with bushels/pounds/bunches/kg/head. A 10-acre enrolment against a 600-bu sale
   pays 12% x 0.0167 = 0.2%. This is the same dimensional defect the certification-premium audit
   (`23-certification-premium-farmer`) records; it directly caps the food-hub premium here.
4. **Audit consequences can be rolled back by a later refusal.** `resolveCertificationSale`
   may suspend the claim and post a fine into `certificationOutcome.state`
   (lines 1179-1191), but a later `INSUFFICIENT_FUNDS` or `settledPricing.refusal` returns
   `preAuditState` (lines 1247-1257, 1223-1239), discarding the suspension/fine. A failed
   attempt can therefore test the audit draw without consequence.
5. **The audit is disclosed as a day list and is once per year on the Night path.**
   `get_certifications` returns `auditSchedule.days` (the exact days the seeded draw fires) while
   `auditCertificationsNight` runs at most once per application per year behind
   `certificationNightAuditKey` (`certifications.ts`, lines 748-849). The sale-side audit
   re-rolls that same deterministic day draw on every sale, so an agent reading the schedule can
   avoid selling on audit days and keep the premium without filing records.

## How to fix

- Add `enablingTool: 'apply_certification'` to the `CERTIFICATION_REQUIRED` refusal in
  `market-channels.ts`, and make `getMarketChannels` publish the gate-specific enabling tool
  (`apply_certification` when unsatisfied, `log_certification_record` when records are due).
- Check `certificationCoversCrop(definition, crop)` in the gate, or reject a channel/cert pair
  whose scopes do not overlap at catalog load (`src/farmbench/catalog/markets.ts`).
- Fix the proration basis: prorate by enrolled acres against *planted acres* or by lot share,
  never acres against sale units (see `23-certification-premium-farmer` for the full analysis).
- Resolve the audit before the sale refusal points, or commit the audit state independently of
  the sale outcome, so a failed attempt cannot erase a suspension or fine.
- Do not publish the exact audit days; publish the probability and the next-audit window only.
