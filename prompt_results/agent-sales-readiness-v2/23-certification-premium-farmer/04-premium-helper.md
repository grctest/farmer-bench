# 04 — Premium helper

**Question:** find live callers of `certificationPremiumPct`; does it multiply a settled price?

## Live callers

`certificationPremiumPct` is defined at `src/farmbench/engine/certifications.ts:275`
(`certificationPremiumPct(state, definitions, cropId, clock, options)`). Across `src/` it has
exactly **two** production call sites, both inside `resolveCertificationSale`:

- `certifications.ts:1208` — `eligiblePremiumPct` (without `requireRecords`), used only to build
  the `premiumWithheldReason` message;
- `certifications.ts:1226` — `premiumPct` (with `requireRecords: true`), the amount actually paid.

A repo grep for `certificationPremiumPct` outside `public/engine*.ts` re-exports and the tool
locals returns no other production caller. The symbol is therefore not advisory: it is the single
premium authority used by the sale resolver.

## Does it multiply a settled price?

Yes. `resolveCertificationSale` returns `premiumPct`, and every public sale handler applies it to
the settled price:

| Tool | Multiplier site |
|---|---|
| `sell_spot` | `markets-tool-sell-spot.ts:695` `settledPricing.priceCentsPerUnit * (1 + pct/100)` |
| `sell_direct` (food hub/direct/CSA) | `market-channels.ts:1469` through the channel settlement |
| `settle_elevator` / `settle_*` logistics | `logistics.ts:1991–1999` `price * (1 + pct/100)` line item |
| livestock processor sale | `registry-livestock-sales.ts:1012–1025` `settledPayoutCents * (1 + pct/100)` |
| specialty contract settlement | `markets-specialty.ts:1906–1923` `payableCents * (1 + pct/100)` |
| marketing contract / direct sale in `markets.ts` | `markets.ts:1314–1327` and `2336–2360` |

## What the helper enforces

- `activeCertifications` only (status must be `certified` and not expired/suspended).
- `certificationCoversCrop` — livestock-product programs never pay a feed-crop premium.
- `local_csa` only matches outlets whose `requires_certification` is `local_csa`
  (`certificationOutletMatches`).
- `processorOutlet === false` withholds livestock-product premiums at non-processor outlets.
- `requireRecords: true` returns 0 unless `certificationRecordsComplete` passes.
- The `saleUnits` option no longer divides premium by acres (the comment at `:321–325` records
  the fix); volume eligibility is instead a cumulative 200 units/acre/year ledger in
  `resolveCertificationSale`.
- `certificationPremiumPct` returns the **max** `premium_pct` among matching active claims, so
  stacking two certifications does not add their percentages.

## Seed-1 probe (runtime-probed)

- `CERT_PAID_HERD`: `sell_spot` data contains `certificationPremiumPct: 9`; effective price
  421c vs 385c base for the same settlement path (1.09×).
- `LOCAL_CSA_PAID`: `sell_direct food_hub` data contains `certificationPremiumPct: 12`.
- `CERT_SKIPPED_DRAW` (records incomplete, audit draw missed): `sell_spot` reports
  `premiumWithheldReason: "No 9% certification premium paid: records incomplete for [CERT-0-90-1]"`
  and pays base only.
- `BASE`: no `certificationPremiumPct` field, effective price 385c.

## Evidence class

- `source-verified`: `certifications.ts#certificationPremiumPct` (275), call sites 1208/1226,
  and every sale-handler multiplication site above.
- `runtime-probed` (seed 1): `CERT_PAID_HERD`, `LOCAL_CSA_PAID`, `CERT_SKIPPED_DRAW`, `BASE`.
