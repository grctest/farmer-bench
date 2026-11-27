# Findings and fixes — malting barley settlement farmer (v2)

Original re-audit of the spec-driven malting sale loop against current source. Every section-4 symbol and helper named by [[lat.md/crops#Crops and soil#Crop quality and rotation memory]] and [[lat.md/marketing-channels#Marketing channels#Specialty contracts]] was opened and traced across `src/` and `tests/`; harvest quality, claim gating, premium constants, both settlement callers, NAV and the committed artifact were checked. Three fixed-seed probe attempts failed with shared-mount EIO before any tool call; no runtime result is fabricated.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | Medium | Malting premium depends on which sale tool is called; `sell_spot` applies no 150¢ premium. | 3, 8 |
| F-02 | Medium-High | No seeded in-spec/out-of-spec artifact; the committed "specialty" scenario is a corn `sell_spot`. | 7, 8 |
| F-03 | Medium | Specialty malting settlement records no buyer standing. | 4, 8 |
| F-04 | Medium | Orientation omits protein inputs, cumulative quality and acceptance reason; claim status has no read tool. | 1, 2, 5, 6 |
| F-05 | **Info (works)** | Harvest-derived quality, spec gate, premium/discount constants, caller-mark rejection and cash posting are live. | 2–5, 8 |
| F-06 | Info (probe limitation) | Three `--seed 1` attempts aborted on 9p EIO while loading CLI command modules. | 7, 8 |
| F-07 | Low | 150¢ premium is duplicated in a code constant and programme terms; README profit prose is stale. | 3, 8 |

---

## F-01 — Medium — premium path depends on the sale tool

- **Evidence:** `MALTING_PREMIUM_CENTS_PER_BU = 150` / `MALTING_FEED_DISCOUNT_CENTS_PER_BU = 40` (`src/farmbench/engine/market-sale-paths.ts:197-198`) are applied by `src/farmbench/tools/registry/markets-specialty.ts:1208-1229` and `src/farmbench/tools/registry/logistics.ts:1124-1138`; grep across `src/farmbench/tools/registry/markets.ts` finds no MALTING reference — `sell_spot` prices only from `settledLotPriceCents`. [[lat.md/events-markets#Markets and prices]]
- **Effect:** an agent selling an in-spec malting lot through the common spot path silently forfeits 150¢/bu; through the specialty path it stacks the additive premium on top of the harvest `valueFactor` (1.00–1.08, `src/farmbench/engine/crop-completion.ts:949-950`) with no published combined band.
- **Fix:** funnel grain sales through one engine quote applying premium/discount once, or make `sell_spot` reject malting-grade lots with `redirect: ['settle_specialty_contract','settle_elevator']`; publish a calibration band for the combined price. [[lat.md/validity#Validity#Calibration and performance]]

## F-02 — Medium-High — no seeded in-spec/out-of-spec evidence

- **Evidence:** `docs/reference/scripted-year-baseline.json:145-173` defines `specialty_ip_malting_sale` with `get_malting_n_guidance` and `sell_spot`; `src/farmbench/runner/scripted.ts:1089-1100` confirms `crop: 'corn'`, no `settle_specialty_contract`. Its `finalHash`/`profitCents`/`targetValueFlowCents` match `pulse_grain_sale` (`:53,149,56,152`). `docs/reference/scripted-year-baseline.json:47-334` has no in-spec-vs-feed scenario; `src/farmbench/validity/counterfactual.ts` has no malting comparison. [[lat.md/validity-evidence#Baselines]]
- **Effect:** no fixed-seed demonstration that managing protein changes cash or NAV; the persona's whole strategy is unproven in the committed artifact.
- **Fix:** add a `malting_settlement` driver staging two barley lots with different persisted reports, settle both through `settle_specialty_contract`, commit `grade`/`payableCents`/`cashCents` and enforce a NAV counterfactual in `scripts/check-reference-year.ts`.

## F-03 — Medium — no buyer standing effect

- **Evidence:** `postSpecialtySettlement` (`src/farmbench/tools/registry/markets-specialty.ts:1367-1436`) posts cash and consumes a slot but contains no `recordSaleReputation` call; `settledLotPriceCents` is called without `counterpartyScore` (`:1012-1035`). Spot and elevator paths do record reputation (`src/farmbench/tools/registry/markets.ts`; `logistics.ts:1205`). [[lat.md/community-welfare#Community and welfare#Counterparty reputation]]
- **Effect:** repeated in-spec malting deliveries do not build buyer relationship or price multipliers; one of the four requested settlement sinks stays dark.
- **Fix:** call `recordSaleReputation(state, buyer, payableCents)` on successful settlement and pass the score into the quote; add a seeded standing assertion.

## F-04 — Medium — orientation blind spots

- **Evidence:** no `proteinInputs` in `src/farmbench/tools/registry/observability.ts` or observation views even though `src/farmbench/engine/crop-operations.ts:261-280` writes it; no tool returns `maltingBarleyQuality`'s `accepted`/`reason` (`src/farmbench/engine/crop-quality.ts:665-703`); `maltingContractClaimStatus` (`src/farmbench/engine/specialty-contracts.ts:416-455`) is not exposed as a read tool; `specialty_sale` is subject to the capped opportunity slice (`src/farmbench/engine/observe.ts:564,1243`). [[lat.md/tool-catalog#Tool catalog#Observation and memory]]
- **Effect:** the agent cannot predict acceptance before committing, and cannot preview why a claim would fail.
- **Fix:** expose `proteinInputs`, `cumulativeQuality`, rotation factor and a `maltingAcceptance`/reason on field and lot reads, and add a `get_malting_claim_status` tool calling `maltingContractClaimStatus`.

## F-05 — Info (verified working, no fix required)

- **Evidence / live-caller chains:** `maltingBarleyQuality` (`crop-quality.ts:665-703`) ← `crop-completion.ts:945` sets `grade`/`valueFactor`; settlement re-checks `lot.grade === 'malting'` and `report.cumulativeDailyQuality >= 0.75` (`markets-specialty.ts:1153-1166`). `maltingContractClaimStatus` (`specialty-contracts.ts:416-455`) live at `markets-specialty.ts:1146,1167` with `MALTING_SPEC_REQUIRED` rejections carrying `specBand`, reason and `enablingTool` (`:1132-1183`). `maltingBarleySettlementCents` (`:458-480`) live at `markets-specialty.ts:1224` and `logistics.ts:1124`. Caller protein/moisture/germination/price/discount marks are ignored or clamped (`markets-specialty.ts:1120-1124,1195-1222`; `specialty-contracts.ts:149-161`), so the premium cannot be minted. Cash posts through `postSpecialtySettlement` (`markets-specialty.ts:1381-1401`) and reaches NAV (`scoring.ts:404,490-511`). Rotation/nitrogen memory is live (`agronomy.ts:1214,1265`; `crop-quality.ts:275,410,470`). [[lat.md/crops#Crops and soil#Crop quality and rotation memory]]
- **Effect:** the v1 grade-bypass, caller-spec mint and negative-discount findings are all disproven in current source.
- **Fix:** none; preserve these mechanics when addressing F-01–F-04.

## F-06 — Info (probe limitation)

- **Evidence:** three `--seed 1` attempts via `./node_modules/.bin/bun` (script twice, direct CLI once) each exited 1 with `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/<leaderboard|report|verify-run>.ts"`; no tool call executed. No live model provider was used. [[lat.md/validity-evidence#Baselines]]
- **Effect:** no runtime comparison of in-spec vs out-of-spec cash; all mechanic claims are source/test verified.
- **Fix:** re-run on a healthy mount or via an in-process dispatcher harness and commit the two lots' exact tool codes and cash deltas.

## F-07 — Low — duplicate premium authority and stale profit prose

- **Evidence:** the 150¢/bu rate appears both as `MALTING_PREMIUM_CENTS_PER_BU` (`market-sale-paths.ts:197`) and `premiumCentsPerBu: 150` in `SPECIALTY_PROGRAMME_TERMS` (`src/farmbench/engine/specialty-contracts.ts:645`) with no invariant between them. Root `README.md:3` quotes −478,835 / +945,707 / +1,469,650 cents while `docs/reference/scripted-year-baseline.json:14-44` records −470,673 / +883,993 / +1,511,275; [[lat.md/validity-evidence#Baselines]] was updated to match the artifact.
- **Effect:** a future terms change could diverge from settlement, and prose grounding misstates the baseline.
- **Fix:** derive the constant from programme terms (one authority), add a doc/artifact consistency check, and refresh the README figures. [[lat.md/validity#Validity#Publication gates]]

## Resolved since v1

- **v1 F-01 (specialty claim ignores harvested grade/quality):** settlement now requires `lot.grade === 'malting'` and `report.cumulativeDailyQuality >= 0.75` (`markets-specialty.ts:1153-1166`), with `maltingBarleyQuality` live at `crop-completion.ts:945`.
- **v1 F-02 (caller-declared malting spec accepted):** caller spec keys are pushed to `ignoredArgs` (`markets-specialty.ts:1120-1124`) and `MALTING_SPEC_REQUIRED` is returned without a persisted harvest report (`:1132-1148`).
- **v1 F-03 (negative caller discount mints cash):** `clampSpecialtyDiscountCents` (`specialty-contracts.ts:149-161`) clamps both the IP and malting discount paths (`markets-specialty.ts:1057-1064,1212-1222`).
- **v1 F-08 (docs contradict baseline):** [[lat.md/validity-evidence#Baselines]] now matches the artifact; residual README drift remains F-07.
- v1 F-04 (premium tool-dependent), F-05 (no seeded probe), F-06 (standing) and F-07 (orientation) remain open and are re-derived as F-01, F-02, F-03 and F-04 above.

## Recommended fix order

1. **F-02** — build the seeded in-spec/out-of-spec driver and counterfactual; this is the only way to prove the price edge end to end.
2. **F-01** — unify premium application across `sell_spot`, `settle_elevator` and `settle_specialty_contract`.
3. **F-04** — expose protein/quality/acceptance through reads so the agent can manage toward spec deliberately.
4. **F-03** — record buyer standing on conforming settlements.
5. **F-07, F-06** — unify the premium authority, refresh prose and re-probe when the mount permits.
