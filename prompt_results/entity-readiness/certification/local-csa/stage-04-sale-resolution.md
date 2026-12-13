# Stage 4 - Sale or payment resolution

Verdict: **Partially functional**. The outlet restriction is enforced correctly at the food hub; proration is unit-broken and a latent boolean outlet match remains.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| One resolver is shared by spot, forage, elevator, direct and livestock sales | source-verified | `resolveCertificationSale` (`src/farmbench/engine/certifications.ts:978-1142`); callers `markets-tool-sell-spot.ts:392`, `markets.ts:842`, `logistics.ts:1849`, `market-channels.ts:1176`, `registry-livestock-sales.ts:925` |
| `local_csa` premium is restricted to the outlet whose catalog row declares it | source-verified | `certifications.ts:254-262` and `:1005-1013` compare `definition.id === outletCertification` through `certificationOutletMatches` (`:523-530`) |
| The production direct sale passes the catalog string | source-verified | `src/farmbench/tools/registry/market-channels.ts:1183-1185` (`outletCertification: channel.requires_certification`) |
| The food hub sale is refused without an active `local_csa` | source-verified | `market-channels.ts:557-578` (`CERTIFICATION_REQUIRED` with `required: 'local_csa'`) |
| The same gate exists on the elevator buyer quote surface | source-verified | `src/farmbench/tools/registry/logistics.ts:394-417` (`premiumChannelEligible`) |
| Boolean `true` outlet matches any definition | source-verified | `certifications.ts:527-529`; production callers never pass it (only tests: `tests/unit/engine/labour-verification-apiary.test.ts:861`, `tests/unit/entity-readiness/contractors-certification-auditor.test.ts:594`) |
| Premium multiplies the settled direct price and reaches cash | source-verified | `market-channels.ts:1240-1243`, then `sellSpotLot` |
| Premium requires complete records | source-verified | `certifications.ts:1054-1069` |
| Other outlets pay nothing for `local_csa` | source-verified | no caller passes outlet info elsewhere; `certificationCoversCrop` alone does not bypass the `local_csa` outlet check |
| Proration mixes acres with sale units | source-verified | `certifications.ts:269-274`; `sell_direct` passes `saleUnits: quantity` (`market-channels.ts:1182`) |
| A suspended claim cannot sell at the food hub | source-verified | `activeCertifications` filters by derived status (`certifications.ts:205-228`); gate `market-channels.ts:557-568` |

## Complete trace

- **Public tools**: `sell_direct` (`market-channels.ts:465`), `quote_direct_channel`-style reads (`src/farmbench/tools/registry/quotes.ts:332-334`), plus the other sale tools that skip the outlet.
- **Registration/availability**: market/logistics registry entries; certification adds no predicate.
- **Handler -> engine mutation**: `resolveCertificationSale` (may suspend/fine), then price multiplication.
- **Scheduler/Night caller**: the same seeded audit fires nightly.
- **Persisted state and invariants**: suspension state and violations; no separate premium record.
- **Observation/alert**: sale result carries `certificationPremiumPct`, `certificationProrationBasis`, `premiumWithheldReason`, record/suspension ids and `enablingTool` (`market-channels.ts:1340-1365`).
- **Ledger/NAV settlement**: premium in cash revenue; fraud fine 50,000 cents (`certifications.ts:605-669`, `compliance.ts:827`).

## Findings

- **LC-01 (Medium)**: proration unit mismatch. Fix: one authority - acre-equivalents from settlement, or cap by enrolled acres with a state-derived yield in `certificationPremiumPct`.
  - Positive regression: 100 enrolled acres / 18,000 units pays the full 12%; 1 acre pays ~0.12%.
  - Negative regression: no-volume sale still pays 12%, max not sum across certifications.
- **LC-03 (Low)**: boolean outlet fallback over-matches. Fix: require a string outlet id, or compare against a persisted channel id. Positive regression: `outletRequiresCertification: true` no longer unlocks `local_csa`. Negative regression: `outletCertification: 'local_csa'` still matches.
