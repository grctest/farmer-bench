# Stage 4 - Premium helper: `certificationPremiumPct`

**Question:** find live callers of `certificationPremiumPct`; does it multiply a settled
price?

## What the design docs promise

`lat.md/compliance-trade.md#Certifications`: "`certificationPremiumPct` is the best active
rate; `resolveCertificationSale` pays it only when `certificationRecordsComplete` passes the
audit." `lat.md/marketing-channels.md#Direct channels` and `#Elevator and freight` describe
the direct and elevator settlement paths that hand an engine quote to the lot reader.

## Live callers

`certificationPremiumPct` is defined at `src/farmbench/engine/certifications.ts:275-334`. In
`src/` its only engine caller is `resolveCertificationSale` (`:1114` for the eligible
headline and `:1132` with `requireRecords: true` for the paid rate). The function is also
re-exported by `public/engine.ts:359` and `public/engine-finance.ts:14` (API surface, not a
second settlement).

`resolveCertificationSale` (`:1039-1223`) is called by seven public sale tools:

| Public tool | Call site | Premium applied to |
|---|---|---|
| `sell_spot` | `tools/registry/markets-tool-sell-spot.ts:393-403`, applied `:691-697` | settled lot unit price |
| `sell_direct` | `tools/registry/market-channels.ts:1179-1191`, applied `:1241-1244` | channel-settled price |
| `settle_elevator` | `tools/registry/logistics.ts:1868-1876`, applied `:1880-1884` | elevator ticket price |
| `settle_specialty_contract` | `tools/registry/markets-specialty.ts:1741-1779` | specialty payable |
| `sell_product` | `tools/livestock/registry-livestock-sales.ts:921-934`, applied `:1226-1230` | product settlement stage |
| `send_to_processing` | `tools/registry/markets.ts:1855-1869` | processor payout (receivable) |
| `sell_forage` | `tools/registry/markets.ts:854-868` | forage lot price |

So the seam is **live**: the helper is multiplied into a settled price and the result reaches
cash (or receivables for the processor). It is not advisory-only.

## What works

- One coverage authority (`certificationCoversCrop`, `:234-243`) for crop and
  livestock-product claims; livestock feed crops cannot earn a product premium.
- `requireRecords: true` at the paid call means a certificate without complete records pays 0.
- `activeCertifications` excludes suspended and expired claims, so a failed audit stops the
  premium at every outlet.
- The best active rate is taken (`Math.max`, `:331`), never summed across stacked claims.

## What is broken

**F-01 (High).** The rate is prorated by `application.acres / saleUnits` (`:324-331`). The
callers' `saleUnits` are bushels, pounds, kilograms, bunches or heads - never acres - so the
number is dimensionally meaningless. Examples from the seed-1 starting farm (40 acres):

| Sale | Headline | Paid proration | Effective |
|---|---|---|---|
| 1,000 bu corn | 9% | 9% x 40/1000 | 0.36% |
| 7,200 bu harvest | 9% | 9% x 40/7200 | 0.05% |
| 40 bu split lot | 9% | 9% x 40/40 | 9% (repeats each ticket) |
| 1 acre enrolled, 1 bu ticket | 9% | 9% x 1/1 | 9% (fee $15) |

Livestock-product claims skip proration entirely (`:322-326`), which shows the formula is not
a deliberate volume cap.

**F-10 (Medium).** Readouts show the headline, not the paid rate.

## Fix

Prorate in acre-equivalents derived from state (`acres x expected yield per acre`), cap the
premium per application-year, and publish the effective rate on the sale result and the
certification readout. Acceptance is in [findings-and-fixes.md](findings-and-fixes.md#f-01-high---certification-premium-is-prorated-by-enrolled-acres-over-sale-units).
