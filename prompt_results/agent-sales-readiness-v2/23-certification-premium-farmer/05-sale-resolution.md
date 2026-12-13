# Stage 5 - Sale resolution

Question: trace `resolveCertificationSale`; is the premium actually paid through the public tool?

## Evidence chain

- Engine: `src/farmbench/engine/certifications.ts#resolveCertificationSale` (`certifications.ts:978-1142`):
  1. filters active, crop-covered applications (`:999-1015`);
  2. computes enrolled acres and proration basis (`:1016-1024`);
  3. computes the eligible rate and the records-required rate (`:1039-1069`);
  4. audits each active claim with incomplete records on a seeded draw (`:1073-1099`), suspending and recording a fraud violation on a hit;
  5. pays `fraudCaught ? 0 : premiumPct` (`:1100`), emits `CERTIFICATION_PREMIUM_WITHHELD` when a rate was withheld (`:1101-1123`), and settles the fraud fine (`:1124-1130`).
- Public tools: `sell_spot` (`markets-tool-sell-spot.ts:392`), `sell_forage`/forage outlet (`markets.ts:842`), direct channel (`market-channels.ts:1176`), specialty (`markets-specialty.ts:1774`), haul outlet (`logistics.ts:1849`), livestock (`registry-livestock-sales.ts:925`).
- The premium is applied to the payable price, and the resulting price is passed as state-derived so the anti-mint clamp does not substitute a second quote (`markets.ts:855-866`; `markets-tool-sell-spot.ts:683-690`).
- Caller price rejection: the sale paths settle through `settledLotPriceCents`/`spotQuoteForLot` (`markets.ts:940-1028`); a caller price cannot create cash.

## What works

The premium is paid through real public sale tools on six paths, it is engine-derived, and a withheld premium is explained in the response and a notice.

## What is broken or missing

- **Proration undercuts the paid rate** (H1, stage 4).
- **`sell_spot` rolls back the audit consequence when the sale is then refused.** `markets-tool-sell-spot.ts:390` snapshots `preAuditState`, `:392-401` runs the audit and adopts `certificationOutcome.state`, but the refusal branch at `:664-684` returns `state: preAuditState`, discarding a just-recorded suspension, violation and fine. A refused lot therefore erases a fraud finding that the Night audit would have kept.
- `markets-tool-sell-spot.ts:389-391` resolves definitions from the catalog only, while `markets.ts:846` uses `certificationsWithTransitional`; in this tree the catalog already has the transitional entry, so behaviour matches, but the two paths have different definition authorities.

## Agent impact

An agent can earn the premium through normal tools, but the effective rate is unpredictable and an audit hit can vanish if the sale fails for an unrelated reason.

## Fix

- Fix the proration (stage 4).
- On a later refusal, return the certification-audited state (`certificationOutcome.state`) for the certification slice, or perform the audit only after the sale's own gates pass. Do not silently restore `preAuditState`.
- Use one definition resolver (`certificationsWithTransitional(context catalog)`) in both paths.
