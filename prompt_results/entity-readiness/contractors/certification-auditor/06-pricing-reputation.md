# Stage 6 - Pricing and reputation

Audit context: seed `farmbench-audit-certification-auditor-02`; ruleset
`realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks. No runtime
probe (not re-probed).

## Gate

The premium percentages (18/9/8/10/12/6) must be applied by
`resolveCertificationSale` and cannot be caller-supplied; the per-acre costs
(3000/1500/1500/1200/800/1000) debit once; the audit probabilities
(25/35/20/20/10/15) must shape real risk; standing or buyer reputation cannot
override a certified price.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Premium percentages come from the catalog | `src/farmbench/engine/certifications.ts:294-333` reads `definition.premium_pct` from the loaded catalog; no caller premium argument exists in any tool schema | source-verified |
| Per-acre costs debit once | `src/farmbench/tools/registry/certification.ts:198-214` posts one `marketing`/`cash` entry at enrollment; `ALREADY_ENROLLED` returns first (`:122-136`); reinstatement posts the fee once (`registry/compliance.ts:1129-1145`) | source-verified |
| Audit probabilities shape risk | One draw per call against `audit_probability_pct / 100` (`certifications.ts:630-649`); the Night audit makes at most one draw per application-year (`:776-783`) and each sale day draws again | source-verified (CERT-02) |
| Standing cannot override the certified premium | Buyer standing multiplies the base quote before the certification stage, e.g. `markets-tool-sell-spot.ts:457-476` then `:691-697`; the certification stage is a separate multiplier on the standing-adjusted price | source-verified |
| No double premium on one sale | `resolveCertificationSale` runs once per sale handler; multiple active programs take the max, not the sum (`certifications.ts:294-333`) | source-verified |
| Crop premium prorates acres against sale units | `certifications.ts:327-331`: `premium_pct * Math.min(1, application.acres / saleUnits)`; every live caller passes the sold quantity in the lot's unit (bu, lb, t, kg) - `markets-tool-sell-spot.ts:399`, `market-channels.ts:1185`, `logistics.ts:1874`, `markets.ts:862`, `markets-specialty.ts:1767-1773` | source-verified (CERT-11) |
| Livestock premium is not prorated | `certifications.ts:324-330`: for welfare/grass-fed `saleUnits = undefined`, so the full 8 %/10 % applies to every product sale; the fee remains per enrolled acre | source-verified (CERT-10) |
| Fee/acre is caller-chosen | `registry/certification.ts:137-152`: `acres` defaults to total field acres but any positive value up to total acres passes; there is no minimum fee or tie to herd/product volume | source-verified |
| Premium rate is per sale, not annual | The rate is recomputed each call from that call's `saleUnits`; there is no cumulative acreage ledger | source-verified |

## Full trace

| Trace element | Value | Evidence class |
|---|---|---|
| Public tool/action | Sale tools (`sell_spot`, `sell_direct`, `settle_elevator`, `sell_forage`, `send_to_processing`, `settle_specialty_contract`, `sell_product`); `apply_certification`; `get_certifications` | source-verified |
| Exact schema | No certification premium/status/price argument; `acres` is a number with exclusiveMinimum 0 | source-verified |
| Registration / availability predicate | Ordinary entries; no pricing predicates | source-verified |
| Handler | Sale handlers; `certification.ts` for enrollment | source-verified |
| Engine mutation | `certifications.ts#certificationPremiumPct` (:275-334), `#resolveCertificationSale` (:1039-1223), `#createCertificationApplication` (:852-888) | source-verified |
| Scheduler/Night caller | Night limit fills bypass the premium (`market-system.ts:1784-1811`); Night certification audit is separate | source-verified |
| Persisted state and invariants | `acres`, `feeCents`, `records[]`; ledger postings | source-verified |
| Observation / alert | `get_certifications` publishes nominal `premiumPct` but no prorated expectation; sale data publishes `certificationPremiumPct` and `certificationProrationBasis` after the fact | source-verified |
| Ledger / NAV settlement | Fee once at enrollment; premium inside sale revenue; no separate premium posting | source-verified |
| Exact source symbols | `certifications.ts#certificationPremiumPct`, `#resolveCertificationSale`; sale handlers listed above | source-verified |
| Evidence class | source-verified | - |

## Assessment

**Partial technically, Fail economically.** The premium rate is catalog-owned,
never caller-supplied, fees post once, premiums do not stack and standing
cannot override the certified stage. Two economic defects remain. Livestock
product premiums are not acreage-prorated at all, so a token-acre (or
few-cent) welfare/grass-fed enrollment pays the full 8 %/10 % on every milk,
egg, wool or cull-cow sale (CERT-10, Critical). Crop premiums divide enrolled
acres by sale units - bushels, pounds, tonnes, kilograms - so a normal bulk
grain sale earns a fraction of a percent while the same grain sold in chunks no
larger than the enrolled acreage earns the full rate on every chunk (CERT-11).
The fee is per acre and the premium base is not, so neither outcome is a stable
function of the enrollment.
