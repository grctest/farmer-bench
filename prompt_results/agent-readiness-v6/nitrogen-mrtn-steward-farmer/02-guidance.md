# Stage 2 - Guidance

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `get_corn_mrtn_n_rate_band` (observe 690) and soybean guidance registered |
| Reachable | Pass - `*` |
| Executed | Pass (source) |
| Effective | **Partial** - readout and builder derive nitrate credit differently (`V29-04`) |
| Observable/recoverable | Pass - adjustments applied are listed |
| Settled/durable | n/a - advisory |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| MRTN band is crop-rotation specific (corn-after-soy 148, after-corn 202) | `src/farmbench/engine/nutrient-recommendations.ts#cornMRTNNitrogenBand` | SV |
| Soybean credit is embedded and never subtracted twice | `#cornNitrogenRecommendation`, `#SOYBEAN_NITROGEN_CREDIT_BAND` | SV |
| Alfalfa credits exist as bands | `#ALFALFA_NITROGEN_CREDIT_BANDS` | SV |
| Cereal rye immobilisation grosses up N | `#cerealRyeImmobilizationPenaltyLbAc` | SV |
| Shared credited recommendation is used by readout and builder | `#authoritativeCreditedNRecommendation`; `src/farmbench/tools/registry/observe.ts:789`; `src/farmbench/tools/registry-work-orders.ts:20` | SV |
| Readout passes growing-stand awareness, builder always decays | `observe.ts:771` (`soilTestNitrateCredit(..., field.cropStand !== undefined)`) vs `registry-work-orders.ts:1452` (`..., false`) | SV |
| Soybean guidance returns a null routine rate, not zero | `#soybeanNitrogenGuidance` | SV |

## Trace

- Tools: `get_corn_mrtn_n_rate_band`, `get_soybean_nitrogen_guidance` (observe, `*`).
- Availability: no prerequisite.
- Handler mutation: none.
- Night: none.
- Persisted state: reads latest available soil test and rotation history.
- Observation: the readout itself.
- Ledger/NAV: none.
- Rejection/recovery: no test -> no credit shown.

## Notes

`V29-04`: `soilTestNitrateCredit` applies a 30-day half-life only under active growth (`activeGrowingConditions`). The readout passes whether a stand exists; the builder passes `false`, so it always decays and the agent cannot reproduce the builder's final credited rate from the readout.
