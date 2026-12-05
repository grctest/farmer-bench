# 04 Certified sale — certified organic / ecosystem

**Stage verdict: Partially functional (source-verified).** Premium gate parity across major outlets is real; proration math is the High defect.

## Outlet parity (all call `certifications.ts#resolveCertificationSale` — source-verified by grep)
| Outlet | Handler location | Premium application | Caller-price defence |
|---|---|---|---|
| `sell_spot` | `markets-tool-sell-spot.ts:364` | `price × (1+premiumPct/100)` applied after `settledLotPriceCents` (~622); echo `certificationPremiumPct` when >0 | Engine quote chain; caller prices ignored/overridden |
| `sell_direct` | `market-channels.ts:1060` | Same pattern (~1090) after channel premium (cap is premium on settled price, not additive stack beyond %) | `ignoredArgs` echoed |
| `markets.ts` sale path (incl. marketing-contract-adjacent handler at :675) | `resolveCertificationSale` → `settled.price × (1+pct/100)` (:688) | Yes | Same |
| `settle_elevator` | `logistics.ts:1788` | Outcome applied (~2008 echo) | Caller price/basis/premium keys ignored (lat tool-catalog) |
| Specialty settle | `markets-specialty.ts:1780` | `payable × (1+pct/100)` rounding at :1797 | Contract settlement clamps; caller discount clamped |
| Livestock products | `registry-livestock-sales.ts:809` | Same resolver (:1113) | Out of persona scope, parity noted |

Forward-contract *collections* (`marketing-contracts.ts#settleDueCollections`) contain **no** `resolveCertificationSale` call (grep-verified absence): a crop forward-contracted before certification/audit state settles at contract terms without premium and without audit trigger. Classified **Not verifiable** as defect-vs-design (contract price may already embed expectation) — disclosed here, Low.

## `resolveCertificationSale` trace (certifications.ts:965)
1. Active certified applications covering crop (`local_csa` additionally needs outlet match by definition id).
2. `eligiblePremiumPct` (no record requirement) vs `premiumPct` (requireRecords:true) — both prorated (below).
3. Per incomplete application: seeded audit draw (`certificationAuditFires`, phase-keyed). Fired → suspend 365d, record violation, deterministic fraud fine (`settleCertificationFraudFines`), paid premium forced 0 for **this** sale even if another application was complete? — `paidPct = fraudCaught ? 0 : premiumPct`: one fired incomplete claim zeroes premium from a *different* complete claim in the same sale. Conservative; noted Low.
4. Withheld premium emits `CERTIFICATION_PREMIUM_WITHHELD` notice with application ids; sale still proceeds at base price (never blocked — "nothing here blocks a sale", file header).
5. Premium computed on engine settled price by handlers; caller cannot set `premiumPct` (no handler reads it from args — grep: only outcomes).

## F09-02 (High) — acres ÷ sale-units proration
`certificationPremiumPct` (certifications.ts:258-262): `rate = premium_pct × min(1, application.acres / saleUnits)` where callers pass `saleUnits = quantity` in lot units (bu/lb/bunches). Dimensions mismatch: 20 enrolled acres selling 2,000 bu → ratio 0.01 → transitional premium 9% becomes 0.09%. Conversely splitting a sale into lots smaller than the acreage *number* (e.g. 20 lots of ≤20 bu on 20 acres) restores full 9% on every lot — same crop, ~100× premium by lot-splitting. Fix: prorate against expected yield units per enrolled acre (catalog yield × acres) or drop proration to a per-lot enrolled-share tracked cumulatively. **Positive regression:** one 2,000-bu sale on 20 enrolled acres pays the published % of the enrolled share. **Negative:** split-lot gaming yields the same total premium as one lot; saleUnits=0/undefined keeps full-premium basis explicitly labelled.

## Settlement durability
Cash posts through each outlet's existing settled-price path (ledger-balanced, once per lot quantity); audit side-effects (suspension/fine) persist in the returned state even when premium is withheld. Receivables only via contract/forward outlets. NAV picks up cash/receivables normally (`scoreFarmRun`); no certification-specific NAV bucket found (premium is realised cash only — correct).
