# Stage 4 — Certified sale

Intended behavior: after harvest, an agent sells a lot through `sell_spot` or a direct channel, and `resolveCertificationSale` pays the best active, crop-covering premium — but only against real records, with a seeded audit catching false claims. Documented in `lat.md/compliance-trade.md#Certifications`, `lat.md/marketing-channels.md#Direct channels`, and `lat.md/enterprise-economics.md#Chains and sale paths`.

## What works now

The premium is genuinely on the live sale path, and CE-1's reachable profile now pays it:

- `sell_spot` resolves certification at `src/farmbench/tools/registry/markets.ts:317-328`, calling `resolveCertificationSale` (`src/farmbench/engine/certifications.ts:425`) with the catalog's certification definitions (which include `organic_transitional`).
- `resolveCertificationSale` filters by `certificationCoversCrop` (`:126`), uses `activeCertifications` (`:136`), and returns the best premium (`:461-465`). `certificationPremiumPct` (`:165`) selects the maximum active rate.
- The premium is applied to the settled lot price at `markets.ts:476-482`: `effectivePrice = settledLotPriceCents(...) * (1 + certificationPremiumPct / 100)`. Caller-supplied `priceCents` is explicitly rejected (`markets.ts:187-195`), so the premium cannot be spoofed.
- Seed-1 probe with an injected 100 bu corn lot and a certified `organic_transitional` claim (2 records filed): `sell_spot` returned `priceCentsPerUnit: 460`, `effectivePriceCentsPerUnit: 545`, `certificationPremiumPct: 9`, `grossRevenueCents: 54500`. The 9% premium reaches real cash.
- The same call is wired in `src/farmbench/tools/registry/market-channels.ts:508` (direct channels) and `src/farmbench/tools/livestock/registry-livestock-sales.ts:348` (livestock products).
- Sale data now surfaces `certificationPremiumPct` and `certificationFraudCaught` (`markets.ts:663-668`), improving over v2.

## What is broken or missing now

- CE-8 (PARTIAL): the premium is still **probabilistic**, not deterministically record-gated. In `resolveCertificationSale` (`:461-488`), a claim with `recordsComplete === false` is added to `recordsIncompleteApplicationIds`, but the premium is only removed if `certificationAuditFires` (`:468`) draws a hit. With a low audit probability, an unchecked claim keeps the premium. This is an intentional "greenwashing is attemptable, detectable and priced" design (`certifications.ts:1-9`), but the prompt asks whether filing actually satisfies an inspector: today, filing is *not required* to collect the premium on a non-audited sale.
- The agent-facing sale result drops `recordsIncompleteApplicationIds` and `suspendedApplicationIds` from `CertificationSaleOutcome` (`certifications.ts:411-418`); only `fraudCaught`/`premiumPct` cross the dispatcher boundary (`markets.ts:663-668`). An agent cannot tell from a sale result that a claim was incomplete but slipped past the audit.
- Crop work needed to create a sellable lot is expensive and out of scope here; in the unmodified seed-1 run the standing corn produced no saleable lot, so a real (non-injected) certified-sale probe still requires a functioning plant/harvest work-order chain (covered by the crops-only audit, not this persona).

## Exact fixes

1. Extend the `sell_spot` success `data` in `src/farmbench/tools/registry/markets.ts:659-705` with `certificationRecordsIncomplete: certificationOutcome.recordsIncompleteApplicationIds` and `certificationSuspended: certificationOutcome.suspendedApplicationIds` so record gaps are visible even when no audit fires.
2. If the design should require records, change `resolveCertificationSale` (`src/farmbench/engine/certifications.ts:461-465`) to award `premiumPct` only when `certificationRecordsComplete(application, definition, clock)` is true; keep the audit draw as an independent fraud/suspension check. Mirror the change in `certificationPremiumPct` (`:165`) only if the read should agree with settlement.
3. Add a regression test pinning that a certified claim with 0 of 2 required records pays 0 premium under deterministic-gating, and that the 35% audit draw still suspends a false claim.
