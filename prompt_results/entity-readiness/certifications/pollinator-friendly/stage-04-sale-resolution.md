# Stage 4 — Sale or payment resolution (`pollinator_friendly`)

**Evidence frame:** seed `farmbench`, ruleset `standard`, 365-day horizon. Source-only; no runtime probe.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| `resolveCertificationSale` applies premium only with complete records | `certifications.ts#resolveCertificationSale:884-1048`; `certificationPremiumPct:223-266` (`requireRecords:true` at `966`) | source-verified | Present |
| Premium applies only on eligible outlets/crops | `certificationCoversCrop:183-191`; `certificationOutletMatches:432-440`; sale filter `904-921` | source-verified | Present (local_csa-specific outlet rule) |
| Caller cannot claim a premium without recorded status | `activeCertifications:193-217` reads `extendedSystems.certifications` + derived status; no caller-supplied status argument | source-verified | Present |
| Every sale outlet enforces the gate | Callers: `tools/registry/markets.ts:609`, `markets-tool-sell-spot.ts:336`, `logistics.ts:1708`, `markets-specialty.ts:1710`, `tools/livestock/registry-livestock-sales.ts:716`, `market-channels.ts:916` | source-verified | Six production call sites found |

## Complete trace

- **Exposed / reachable:** resolution has no dedicated tool; it is invoked inside sale handlers. Each caller supplies state-derived crop id and sale volume; no caller-supplied premium percentage is accepted.
- **Executed:** `resolveCertificationSale` filters active applications to those covering the sold crop (`904-921`), computes an "eligible" premium without the record gate (`945-959`) and a paid premium with `requireRecords:true` (`960-975`), then withholds whenever the eligible premium is positive but the record-gated premium is zero (`1006-1029`). A caught audit suspends the claim and zeroes the premium (`976-1005`); `paidPct = fraudCaught ? 0 : premiumPct` (`1006`).
- **Effective:** sale handlers multiply price by `(1 + certificationPremiumPct/100)`, e.g. `markets.ts:620-622` and `markets-tool-sell-spot.ts:562`; specialty uses `Math.round(payableCents * (1 + premiumPct/100))` (`markets-specialty.ts:1727`). The percentage is always engine-derived.
- **Anti-forgery:** `certificationPremiumPct` reads only `state.extendedSystems.certifications` and catalog definitions (`237-241`). There is no argument for a caller-declared certification status, premium or outlet flag; `outletCertification` is passed from the catalog channel by the caller handler.
- **Proration (Low):** when `saleUnits` is supplied the premium is scaled by `min(1, application.acres / saleUnits)` (`certificatePremiumPct:258-263`) and the basis is disclosed in the sale result (`prorationBasis`, `927-930,1046`). The enrolled acreage originates from the agent's `apply_certification` argument, bounded by total field acres (`certification.ts:100-115`).
- **Settled and durable:** the premium is a price adjustment inside the sale handler's own ledger posting; `resolveCertificationSale` adds only notices, suspensions and (on fraud) a fine posting. No second cash leg is minted here.
- **Reality for this entity:** because `activeCertifications` requires derived status `certified` (`certifications.ts:211`), and `pollinator_friendly` reaches that status only ~730 days after enrolment, every in-season sale returns `active.length === 0` (`931-943`) with `premiumPct: 0` and no withholding notice. The gate is correctly implemented but has no in-horizon subject (`PF-01`).

## Verdict

**Partially functional.** Sale-time gating is source-verified at six outlets, with no caller-controlled premium. The premium is unreachable for `pollinator_friendly` in a 365-day run, and the effective fraction depends on agent-chosen enrolled acres and sale volume.
