# Stage 04 — Sale or payment resolution

**Verdict: Partially functional (source-verified).** `resolveCertificationSale` pays the 12% premium only at the catalog outlet that declares `requires_certification: "local_csa"` (`food_hub` via `sell_direct`), only with complete records, and independently of any caller value. The premium is nevertheless bounded by a unit-blind 200-unit/acre/year ledger that is not disclosed at that outlet (**CER-02**), and the engine still accepts a bare boolean outlet flag (**CER-12**).

## Scope

Verify `resolveCertificationSale` pays the premium only on the restricted outlet set, at every eligible outlet, and only with recorded status and complete records; verify caller-forgery resistance and duplicate-payment guards.

## Trace

| Step | Detail | Symbol — evidence |
|---|---|---|
| Eligibility filter | `activeCertifications` (derived `certified` status) → `certificationCoversCrop` → livestock-processor filter → `local_csa` outlet gate `certificationOutletMatches(definition, outletCertification ?? outletRequiresCertification)` | `engine/certifications.ts#resolveCertificationSale` (lines 1150–1178) — source-verified |
| Premium computation | `certificationPremiumPct` (line 275) returns the best active rate (12% for `local_csa`) only for crop-covering, outlet-matching, records-complete claims; `resolveCertificationSale` calls it with `requireRecords: true` (line 1226) | `engine/certifications.ts#certificationPremiumPct`; `#resolveCertificationSale` — source-verified |
| Outlet set | `markets.json` declares only `food_hub` with `"requires_certification": "local_csa"`; `sell_direct` passes `outletCertification: channel.requires_certification` (line 1289) | `catalog/data/markets/markets.json:171`; `tools/registry/market-channels.ts` line 1280 — source-verified |
| Channel gate | `sell_direct` returns `CERTIFICATION_REQUIRED {channel, required}` before any sale when `channel.requires_certification` has no active matching certification | `tools/registry/market-channels.ts` lines 591–612 — source-verified |
| Price application | `salePrice = round(settledPrice × (1 + premiumPct/100))`; `sellSpotLot(..., trustedPrice=true)`; no caller price key is honoured; `ignoredArgs` echoes caller price keys | `tools/registry/market-channels.ts` lines 1335–1355; `engine/direct-channels.ts#directSalePriceCents` — source-verified |
| Non-declaring outlets | `sell_spot`, `settle_elevator`, `sell_forage`, `settle_specialty_contract`, `sell_product` call `resolveCertificationSale` without an outlet declaration, so `local_csa` is filtered out (premium 0%). The three outlets that never call the resolver (`deliver_to_coop`, `trade_with_neighbour`, `settle_negotiated_sale`) likewise cannot pass an outlet declaration, so they cannot leak a `local_csa` premium | `markets-tool-sell-spot.ts:388`; `markets.ts:1314,2336`; `logistics.ts:1998`; `markets-specialty.ts:1906`; `registry-livestock-sales.ts:1012` — source-verified |
| Records gate | `certificationRecordsComplete` false ⇒ premium 0 and `premiumWithheldReason`; the premium result is `fraudCaught ? 0 : premiumPct` | `engine/certifications.ts` lines 1245–1305 — source-verified |
| Cumulative cap | `capUnits = acres × 200`; `paidPct = basePaidPct × min(saleUnits, remaining)/saleUnits`; ledger key `cert_premium_units:<appId>:<year>` in `programsState.funds` | `engine/certifications.ts` lines 1318–1345 — source-verified |
| Audit on sale | incomplete records run `certificationAuditDecision`; a fired draw suspends, records a `certification_fraud` violation and posts the 50,000c fine once | `engine/certifications.ts` lines 1253–1308; `#settleCertificationFraudFines` — source-verified |
| Rollback | `sell_direct` returns `preAuditState` on any settlement refusal, insufficient labour cash, or thrown sale | `tools/registry/market-channels.ts` lines 1346, 1372, 1500 — source-verified |
| Result | `certificationPremiumPct`, `certificationFraudCaught`, `premiumWithheldReason` + incomplete/suspended ids + `enablingTool` | `tools/registry/market-channels.ts` lines 1465–1487 — source-verified |

## Evidence matrix

| Concern | Tool / action | Predicate | Engine | Persisted | Observation | Symbol | Evidence |
|---|---|---|---|---|---|---|---|
| 12% premium | `sell_direct` (`food_hub`) | certified `local_csa` + covered crop + `outletCertification === "local_csa"` + `recordsComplete` | `resolveCertificationSale` → `certificationPremiumPct` | inventory consumed; ledger revenue; `programsState.funds` cap units | `certificationPremiumPct` in result | `certifications.ts#resolveCertificationSale` (line 1133) | source-verified |
| Outlet restriction | every sale path | outlet must be declared `local_csa` | `certificationOutletMatches` | — | `CERTIFICATION_REQUIRED` on `food_hub` without it; 0% elsewhere | `certifications.ts#certificationOutletMatches` (line 603) | source-verified |
| Records gate | same | `certificationRecordsComplete` | `requireRecords: true` | — | `premiumWithheldReason`; `CERTIFICATION_PREMIUM_WITHHELD` notice | `certifications.ts#certificationRecordsComplete` (line 614) | source-verified |
| Caller forgery | `sell_direct` args | no caller premium/pct accepted; caller prices echoed in `ignoredArgs` | engine price + channel standing + premium | ledger | `ignoredArgs` | `tools/registry/market-channels.ts` lines 1335–1355 | source-verified |
| Annual bound | any resolved sale | `saleUnits` + `acres × 200` | `certificationPremiumUnitsUsed`; funds write | `programsState.funds['cert_premium_units:<id>:<year>']` | not disclosed by `sell_direct` (**CER-02**) | `CERTIFICATION_PREMIUM_ELIGIBLE_UNITS_PER_ACRE` (line 337) | source-verified |
| Audit & suspension | sale with incomplete records | seeded 10% | `certificationAuditDecision` → `suspendCertification` → `recordViolation` → `settleCertificationFraudFines` | application status, violation, ledger fine | `certificationFraudCaught`, `suspendedApplicationIds`, `enablingTool` | `certifications.ts#suspendCertification` (line 1023) | source-verified |
| Duplicate payment | repeated sales | cumulative cap keyed by application-year; lot quantity depletes | `certificationPremiumUnitsUsed` | funds ledger | next sale's `certificationPremiumPct` shrinks | `certifications.ts#certificationPremiumUnitsUsed` | source-verified |

## Issues

- **CER-02 (High)** the 200-units/acre/year cap is unit-blind. `sell_direct` sells sunflower in pounds (`unit_by_crop.sunflower = "lb"`, 2,200 lb/ac ceiling): 40 acres × 200 = 8,000 lb cap ⇒ ≈1.1% effective 12% at ceiling. `sell_direct` does not publish `enrolledAcres`, `saleUnits` or `prorationBasis`; `get_certifications` advertises `premiumPct: 12` with no cap note.
- **CER-12 (Low)** `certificationOutletMatches(definition, true)` returns `true`, so a bare boolean outlet flag would unlock `local_csa` anywhere. No production handler passes the boolean (all pass the catalog id), and an existing test asserts the boolean path.
- The docs' claim that every crop sale path resolves through `resolveCertificationSale` is overstated (`deliver_to_coop`, `trade_with_neighbour`, `settle_negotiated_sale` bypass it), but that gap cannot leak a `local_csa` premium because those paths carry no declared outlet.
