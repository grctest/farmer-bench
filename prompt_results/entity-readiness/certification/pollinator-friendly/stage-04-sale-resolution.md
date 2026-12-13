# Stage 4 - Sale or payment resolution

Verdict: **Partially functional**: the premium is real and record-gated on all covered crop sales, but proration is unit-broken and one covered crop cannot be sold.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| The shared resolver applies the premium on every covered-crop outlet | source-verified | `resolveCertificationSale` (`src/farmbench/engine/certifications.ts:978-1142`); callers `markets-tool-sell-spot.ts:392`, `markets.ts:842`, `logistics.ts:1849`, `market-channels.ts:1176`, `registry-livestock-sales.ts:925` |
| The pollinator premium has no outlet restriction | source-verified | only `local_csa` gets the outlet branch (`certifications.ts:254-262`, `:1005-1013`) |
| Premium requires complete records at sale | source-verified | `certifications.ts:1054-1069` |
| A caller cannot forge the premium | source-verified | engine-derived prices (`markets.ts:853-860`; `market-channels.ts:1240-1243`) |
| `cover_mix` has no sale outlet | source-verified | `src/farmbench/catalog/data/markets/markets.json:180-186` ("Cover-mix soil service (no sale outlet)", `channel_type: contract`) |
| Proration mixes acres with sale units | source-verified | `certifications.ts:269-274`; callers pass product quantity |
| Premium reaches cash | source-verified | `market-channels.ts:1240-1257`; `markets.ts:855` |

## Complete trace

- **Public tools**: `sell_spot` (`markets-tool-sell-spot.ts:128`), `sell_forage` (`markets.ts:688`), `settle_elevator` (`logistics.ts:1414`), `sell_direct` (`market-channels.ts:465`), livestock sale.
- **Registration/availability**: standard market/logistics entries.
- **Handler -> engine mutation**: `resolveCertificationSale` (audit/suspension possible), then premium on the settled price.
- **Scheduler/Night caller**: the same seeded audit nightly.
- **Persisted state and invariants**: suspension state and violations only.
- **Observation/alert**: sale result fields (`certificationPremiumPct`, `certificationProrationBasis`, withheld reason, enabling tool).
- **Ledger/NAV settlement**: premium in cash; fraud fine 50,000 cents (`certifications.ts:605-669`, `src/farmbench/engine/compliance.ts:827`).

## Findings

- **PF-03 (Medium)**: proration unit mismatch. Fix: one authority - acre-equivalents from settlement or an engine cap by enrolled acres.
  - Positive regression: 100 acres / 18,000 units pays the full 6%; 1 acre pays ~0.06%.
  - Negative regression: no-volume path still pays 6%; max not sum.
- **PF-05 (Low)**: `cover_mix` is certified but unsaleable, so the definition advertises a covered crop with no outlet. Fix: drop it from `crop_ids` or route cover-mix sales through the cover-mix service channel.
  - Positive regression: every certified crop has a reachable sale path.
  - Negative regression: the other six crops keep their premium.
