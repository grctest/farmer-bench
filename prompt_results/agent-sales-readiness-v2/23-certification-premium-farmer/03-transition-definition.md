# Stage 3 - Transition definition: `ORGANIC_TRANSITIONAL_DEFINITION`

**Question:** is the transitional status honored by the sale path?

## What the design docs promise

`lat.md/compliance-trade.md#Certifications` calls
`certifications.ts#ORGANIC_TRANSITIONAL_DEFINITION` "the reachable one-season profile: zero
transition years, 9% premium, 35% audit probability, 1,500 cents per acre and two annual
records - the catalog's three-year organic transition cannot pay inside 365 days". It also
says `certificationStatus` is clock-derived.

## What the code does

- The constant: `engine/certifications.ts:25-37`, `crop_ids: ['*']`.
- The catalog row: `catalog/data/certifications/certifications.json:33-61`, explicit crop
  list, same premium/fee/audit/record numbers.
- `certificationsWithTransitional` (`certifications.ts:175-184`) appends the constant only
  when no definition with that id exists - the catalog row always shadows it.
- Status: `certificationStatus` (`:79-105`) compares the clock ordinal with
  `startedAt + transition_years * 365`; `createCertificationApplication` precomputes
  `certifiedAt` (`:867-882`), so a zero-transition application is certified immediately.
  `activeCertifications` (`:246-269`) filters on that status, so the sale path honors it.
- Definition sets at outlets: `sell_forage` and `send_to_processing` append the constant
  (`tools/registry/markets.ts:856-858`, `1857-1859`); `sell_spot`, `sell_direct`,
  `settle_elevator`, `settle_specialty_contract` and `sell_product` pass the raw catalog
  (`markets-tool-sell-spot.ts:390-391`, `market-channels.ts:556-557`,
  `logistics.ts:1866-1867`, `markets-specialty.ts:923-927`,
  `registry-livestock-sales.ts:912-913`).

## Assessment

**Works.** With the shipped catalog the transitional claim is certified on application and
honored by every traced outlet: the definition id resolves, the status is `certified`, and
the premium helper sees it. The three-year organic row is honestly labelled carryover-only
(`certificationActivationNote`, `:212-226`) and requires `confirm: true` to enrol.

**Broken / missing.**

- Two authorities for the same profile (engine constant with `'*'` versus catalog list) and
  inconsistent appending across outlets (F-11). Today the catalog shadows the constant; a
  catalog edit or removal creates an application the spot/direct/elevator paths cannot pay.
- `certificationUnreachableThisRun` (`:187-192`) is year-blind (F-13).
- No lot or sale result carries a "transitional" label distinct from "certified" - the
  product is treated as fully certified at settlement (`certificationCoversCrop` has no
  transitional discount; the premium difference lives only in the definition's
  `premium_pct`).

**Fix.** Keep one definition authority, use it at every outlet, and label transitional
output on the lot/sale row.
