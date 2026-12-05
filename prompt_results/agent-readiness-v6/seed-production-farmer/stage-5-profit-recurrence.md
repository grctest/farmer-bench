# 99 Stage 5 — Profit and recurrence

Seed `1` / single ruleset / 365d. Runtime not re-probed; **source-verified**.

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | **Fail for seed-as-product** | `byproductSaleGate('seed-*') → NOT_SELLABLE` ("seed is an input lot, not a marketable harvest lot", `diversified-enterprises.ts:302-315`), enforced at direct (`market-channels.ts:413`), specialty (`markets-specialty.ts:941`), and Night market (`market-system.ts:1390`) outlets |
| Reachable | Fail (seed) / Pass (IP grain) | A harvested grain lot from an approved-SKU planting carries `specialtyIdentity` and settles through `settle_specialty_contract` at commodity + 50c/bu premium when all gates met (`ipPremiumCents`, `specialty-contracts.ts:646-671` terms; lat `marketing-channels.md` Specialty contracts) — that is IP grain revenue, not seed-lot revenue |
| Executed | Partial | Specialty settlement consumes/decrements the lot, ignores caller prices, and re-derives identity from the seed chain (`markets-specialty.ts:852-897,995+`); failed lots price at commodity −40c/bu |
| Effective | Fail (persona) | No certified-seed price, grading-to-seed-lot minting, or seed sale exists: harvest mints grain lots (`productId` = crop), never `seed-*` lots. The farm cannot produce its stated product |
| Observable | Pass | Premium/downgrade reasons surface in settlement data |
| Settled/durable | Pass (grain) | Cash/`crop_sales` posting balanced; identity survives ticks |
| Repeatable | Partial | A second IP grain year reuses the same machinery; a second *seed* year has no more meaning than the first |

Technical (persona): **Not functional**. Technical (IP grain): **Partially functional**. Economic: **Not established** — there is no seed revenue to price, and no runtime evidence was taken; the 50c/bu IP premium is not seed economics.
