# Welfare certified - findings and fixes (fresh audit)

Fixed setup: seed 42, `realism_v1`, standard diversified farm, 365-day horizon. Runtime: **not re-probed**. Prior ids are preserved where the independently re-derived finding matches.

---

## WF-F01 - No livestock outlet can earn the welfare premium, and a livestock-only farm cannot enrol (High)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/certifications.ts:195-202` (`certificationCoversCrop` is literal list membership), welfare `crop_ids` in `src/farmbench/catalog/data/certifications/certifications.json` (corn, oats, barley, sorghum, alfalfa, cover_mix), livestock sale `src/farmbench/tools/livestock/registry-livestock-sales.ts:925-933` (`cropId: productId`) and premium use `:1239`; enrolment `src/farmbench/engine/certifications.ts:383-403` and `:446-451` (`hasCommodity` needs feed-crop acreage).
- **Why it matters:** the certification is defined as an animal-welfare status tied to processor reputation, yet milk, meat, eggs and honey are never covered, so the premium is dead exactly where it is meant to apply. It pays only on sales of the six feed crops, and a herd-only farm is refused at enrolment.
- **Exact fix:** map welfare eligibility and premium to livestock products/species (e.g. a `productFamilies` or species field on the definition) and make `hasCommodity` accept herds meeting the welfare standard without requiring feed-crop acreage. Keep the feed-crop coverage if intended, but as an addition.
- **Positive regression:** a welfare-certified farm selling milk or a finished animal earns the published 8% premium; a herd-only farm can enrol.
- **Negative regression:** an uncertified sale earns nothing, and a below-standard herd is still refused.

---

## WF-P1 - Premium prorated by acres over sale units, collapsing the 8% (High)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/certifications.ts:269-274`; callers passing product quantity as `saleUnits` (`markets-tool-sell-spot.ts:398`, `markets.ts:850`, `logistics.ts:1855`, `market-channels.ts:1182`, `markets-specialty.ts:1774`, `registry-livestock-sales.ts:925`).
- **Why it matters:** 160 acres over a 5,000-unit sale pays 0.26% instead of 8%; splitting a lot restores the rate. The fee is not prorated, so the economics invert.
- **Exact fix:** make the proration basis dimensionally coherent in `certificationPremiumPct` (acre share, expected production, or an acre-share cap), once for every certification.
- **Positive regression:** every outlet pays the documented rate for a realistic sale.
- **Negative regression:** uncertified/suspended/incomplete claims pay 0 and a 1-acre enrolment does not get the full rate on a large sale.

---

## WF-L1 - Outlet eligibility enforced only for `local_csa` (Low)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/certifications.ts:254-262`, `:1005-1013`, `:523-530`.
- **Why it matters:** a channel requiring a different certification does not stop this premium; the outlet gate is asymmetric across programs.
- **Exact fix:** apply the channel requirement for every definition with an outlet scope, or document the program as channel-neutral.
- **Positive regression:** a channel requiring another program pays no welfare premium.
- **Negative regression:** an unrestricted sale still pays it.

---

## WF-L2 - Certified applications never expire or renew (Low)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/certifications.ts:791-827` (no `expiresAt`); expiry support at `:94-99` is dead state.
- **Why it matters:** there is no missed-deadline failure and no annual renewal; the certification is perpetual once granted.
- **Exact fix:** set `expiresAt` at enrolment and renew on complete records, or document perpetual status.
- **Positive regression:** a certified application expires after its term and reads `expired` until renewed.
- **Negative regression:** an in-term application stays certified.

---

## WF-L3 - Welfare certification and processor reputation are parallel, not linked (Low)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/reputation.ts:438-456` (`recordWelfareReputation` reads only a herd welfare score), `src/farmbench/tools/registry/markets.ts:1899-1903` (caller), `src/farmbench/engine/certifications.ts` (no welfare-certification read of standing, no reputation write).
- **Why it matters:** the prompt describes the certification as "tied to processor reputation", but holding it changes no standing and standing changes no certification outcome; the reputation move happens on every processor delivery regardless.
- **Exact fix:** have the processor-delivery welfare record read `welfare_certified` status (and records) as a factor, and/or expose standing on the certification status card.
- **Positive regression:** a certified welfare herd's delivery moves standing more than an uncertified one, and the card shows the standing.
- **Negative regression:** an uncertified delivery still records its own welfare delta.

---

## Summary

| Finding | Severity |
|---|---|
| WF-F01 | High |
| WF-P1 | High |
| WF-L1 | Low |
| WF-L2 | Low |
| WF-L3 | Low |

Counts: 0 Critical, 2 High, 0 Medium, 3 Low. Runtime was not re-probed.
