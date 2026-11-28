# Stage 4 — Sale or payment resolution (`local_csa`)

**Verdict: Partially functional.** The 12% premium is record-gated and pays at the certification-requiring outlet; proration and the boolean outlet flag remain gaps.

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Resolver | `certifications.ts#resolveCertificationSale:884-1048` | source-verified | record-gated premium, seeded audit |
| Resolver callers | grep `resolveCertificationSale` | source-verified | 6 callers |
| Outlet access gate | `market-channels.ts:427-448` | source-verified | `sell_direct` refuses `food_hub` unless an active definition id equals `channel.requires_certification` |
| Outlet premium arg | `market-channels.ts:923` | source-verified | passes boolean `outletRequiresCertification`, not the catalog id (CER-12, Low) |
| Engine outlet match | `certifications.ts#certificationOutletMatches:433-440` | source-verified | supports string id; resolver accepts `outletCertification`, but no caller supplies it |
| Proration | `certifications.ts#certificationPremiumPct:258-263` | source-verified | `12 × min(1, acres/saleUnits)` (CER-02) |

## Complete trace

`sell_direct` → exact-id access gate (`local_csa` required) → `resolveCertificationSale({ outletRequiresCertification: true })` → `certificationOutletMatches` sees boolean true, so every active definition covering the crop is premium-eligible (not narrowed to `local_csa`). Because `food_hub` is the only certification-requiring outlet and the access gate requires `local_csa`, the practical premium restriction holds; CER-12 is downgraded to Low. No runtime probe.
