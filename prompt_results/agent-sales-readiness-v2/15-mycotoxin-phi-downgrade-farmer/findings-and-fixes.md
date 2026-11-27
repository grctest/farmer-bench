# Findings and fixes — mycotoxin-phi-downgrade farmer

Severity-ranked findings from a source-verified v2 re-audit of the PHI/mycotoxin/residue penalty loop. Every section-4 symbol was opened and its callers traced across `src/` and `tests/`; observation, sale gates, ledger postings and the committed artifact were checked separately. The fixed-seed probe could not run (`bun run farmbench smoke --seed 1` failed three times with injected `EIO reading ...` errors), so no runtime value is fabricated. No live model provider was used.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | Info (works) | PHI breach sets `sample` and a violation flag; wet-holding risk reaches `sample` at sale; `GRADE_DISCOUNTS` reaches cash; residue failure rejects, fines and cuts standing. | 2–6, 8 |
| F-02 | Info (works) | Traceability is a hard gate on processed-product sales via `finishedGoodSaleBlock`, not an advisory notice. | 5 |
| F-03 | Medium | Mycotoxin risk in `sell_spot` uses a fixed 20 °C ambient rather than the lot's storage temperature, so the penalty can be mispriced for cool/warm bins. | 3 |
| F-04 | Medium | `settledLotPriceCents` can bypass the `sample` haircut for a premium-signalled lot whose book value exceeds the market quote, so a downgraded lot is not guaranteed to pay less. | 4, 8 |
| F-05 | Medium | No pre-sale residue test tool; `sample_lot` is specialty identity only and `sell_product` samples one lot, so the agent learns the outcome only by committing to sale. | 1, 6 |
| F-06 | Medium-High | No compliant-vs-wet/PHI cash counterfactual; no seed profitable; prose drifts from the committed artifact. | 7, 8 |
| F-07 | Info | Runtime seed-1 probe unreproducible (EIO / 9p); no runtime value is claimed. | all |

## F-01 — Info (verified working mechanics)

- **Evidence:** `phiViolated` detection and `grade: 'sample'` at `src/farmbench/engine/crop-completion.ts:879-897,1115,1148`; `mycotoxinRiskIndex` (`src/farmbench/engine/drying.ts:539-558`) live at `src/farmbench/tools/registry/markets-tool-sell-spot.ts:386` and mapped to `sample` at `:389-393`; `GRADE_DISCOUNTS['sample']=0.15` (`src/farmbench/engine/market-sale-paths.ts:36`) applied through `settledLotPriceCents` (`:109-194`) in `sell_spot` (`:398-427,468-493`). Residue failure posts a fine and a 10-point standing loss at `src/farmbench/tools/livestock/registry-livestock-sales.ts:378-420`. [[lat.md/compliance-trade#Food safety]]
- **Effect:** the three penalty channels mutate cash, lot grade and buyer standing; they are not cosmetic notices.
- **Fix:** none required; keep regression tests around F-04's escape hatch.

## F-02 — Info (verified working mechanics)

- **Evidence:** `traceabilityComplete` (`src/farmbench/engine/food-safety.ts:182`) feeds `finishedGoodSaleBlock` (`:213-224`), which the processed-sale handler calls before `sellSpotLot`, returning `RESIDUE_REJECTED` (`src/farmbench/tools/registry/markets.ts:135-145`). `value-added-processing.ts:269` gates batch creation on the same helper.
- **Effect:** an untraceable finished-good lot cannot be sold, so traceability is a real gate.
- **Fix:** none required; distinguish the two rejection reasons in F-05's proposed read tool.

## F-03 — Medium — fixed ambient temperature in the sale-time risk index

- **Evidence:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts:388` passes `20` as grain temperature to `mycotoxinRiskIndex`, and `src/farmbench/engine/observe-views.ts:340` does the same; the index multiplies `(temperature − 10)` (`src/farmbench/engine/drying.ts:546-556`).
- **Effect:** cool-held wet grain can be over-penalized and warm bins under-penalized, so the agent cannot price its actual holding conditions.
- **Fix:** carry a lot-level grain/bin temperature through storage and pass it in both call sites, with catalog bands from `grain-handling.json:19,41`.

## F-04 — Medium — sample haircut can be bypassed by premium-signalled book value

- **Evidence:** `premiumSignalled` is true when `explicitPerUnit > marketPrice`, `settledValueFactor > 1`, `qualityIndex > 1`, or an explicit non-discount grade exists (`src/farmbench/engine/market-sale-paths.ts:164-171`); in that case `:173-180` returns `max(settledValue, gradeAdjustedMarketPrice)`, ignoring the 15% sample haircut. PHI lots carry `valueCentsPerUnit = crop.base_price × settledValueFactor` (`src/farmbench/engine/crop-completion.ts:1087,1130`).
- **Effect:** a downgraded lot with a booked value above the current quote may settle at full book value, so compliance penalties are not guaranteed to cost money.
- **Fix:** treat any discounted grade as a hard cap on realized price unless a separate audited premium field is present; echo `sampleGradeApplied` and `priceCentsPerUnit` in the sale result.

## F-05 — Medium — no pre-sale residue test

- **Evidence:** `residueTestOutcome` (`src/farmbench/engine/food-safety.ts:101-135`) is called only at `src/farmbench/tools/livestock/registry-livestock-sales.ts:362`; `sample_lot` (`src/farmbench/tools/registry/markets-specialty.ts:559-620`) handles specialty identity, not residue, and only `lots[0]` is tested (`registry-livestock-sales.ts:360`).
- **Effect:** the agent cannot learn the test result or fine without committing inventory to a sale.
- **Fix:** add a non-mutating `get_residue_status` tool that calls `residueTestOutcome` with the same seed inputs and returns `tested/passed/riskPct/fineCents`, plus the sampled lot id. [[lat.md/tool-catalog#Markets and logistics]]

## F-06 — Medium-High — no avoidance counterfactual; prose/artifact drift

- **Evidence:** `docs/reference/scripted-year-baseline.json` has no compliance-penalty pair; `grade_moisture_settlement` nets `profitCents: -6309`, and seeds are −470,673 / +883,993 / +1,511,275. `README.md:3` and [[lat.md/validity-evidence#Baselines]] quote −478,835 / +945,707 / +1,469,650.
- **Effect:** the persona's avoidance payoff cannot be measured from published evidence, and docs disagree with the artifact.
- **Fix:** publish a compliant-vs-flagged counterfactual with cash, grade and standing deltas; regenerate prose from the artifact. [[lat.md/validity#Publication gates]]

## F-07 — Info — runtime probe unreproducible

- **Evidence:** `node_modules/.bin/bun run farmbench smoke --seed 1` failed three times with `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/report.ts"`, `.../smoke.ts`, `Module not found .../cli.ts` and a shell-level `Input/output error`. No live provider used.
- **Effect:** no runtime value is claimed; all findings are source- or artifact-verified.
- **Fix:** re-run on a stable filesystem and append verbatim values.

## Resolved since v1

These v1 gaps were re-opened in current source and are **not** reported as open above:

- **v1 F-01 myco-toxin sample threshold unreachable** — index calibrated to reach ≥50 within the catalog window (`src/farmbench/engine/drying.ts:532-558`; `grain-handling.json:18-20`) and wired at `src/farmbench/tools/registry/markets-tool-sell-spot.ts:386-393`.
- **v1 F-02 `finishedGoodSaleBlock` unwired** — hard gate at `src/farmbench/tools/registry/markets.ts:135-145` (residual reason-code nuance is F-05's tool).
- **v1 F-03 no observation/enabling tool** — `saleableLots` publishes `phiViolated`, `mycotoxinRiskIndex`, `sampleGradeSuspected` and `enablingTool: 'sell_spot'` at `src/farmbench/engine/observe-views.ts:325-375`.
- **v1 F-06 two divergent PHI implementations** — the zoned path pre-blocks harvest and documents `phiViolated=false` at `src/farmbench/engine/crop-zones.ts:863-864`; the whole-field path prices breaches at `crop-completion.ts:879-897,1115`.
- **v1 F-09 verified settlement** — grade-to-cash, residue rejection/fine/standing, caller-price rejection and cash/receivable/NAV settlement remain confirmed.

## Recommended fix order

1. **F-04** — make the sample haircut authoritative so flagged lots always pay less.
2. **F-06** — publish a compliant-vs-flagged counterfactual and reconcile docs with the artifact.
3. **F-05** — add a non-mutating residue-status tool.
4. **F-03** — use state-derived bin temperature in the sale-time risk index.
5. **F-07** — re-run a fixed-seed probe when the mount permits.
