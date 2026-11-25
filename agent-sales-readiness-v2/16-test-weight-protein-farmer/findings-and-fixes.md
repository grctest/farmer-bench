# Findings and fixes — test-weight-protein farmer (v2)

Re-derived from current source. Each finding cites a file/symbol pair with its live caller chain or a committed artifact. Severity: Critical / High / Medium-High / Medium / Low / Info.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | Info (works) | N→protein→malting→lot value→cash chain is live; caller prices rejected; spec-less lots are refused. | 3, 5, 6 |
| F-02 | Medium-High | Standard-path test weight is still a synthetic quality proxy, though now persisted on the lot. | 2, 4 |
| F-03 | Medium-High | No pre-sale quality-price schedule tool; protein is in one bounded observation slice only. | 1, 3 |
| F-04 | Medium | Accepted malting value factor saturates at 1.08; no within-band gradient or calibration band. | 2, 7 |
| F-05 | Medium | `valueCentsPerUnit` / `settledValueFactor` / `qualityIndex` settlement branches are dead for standard lots. | 6 |
| F-06 | Medium | Grade/protein never move buyer standing; standing delta is a flat revenue-threshold gain. | 8 |
| F-07 | Medium | No committed malting-vs-feed counterfactual; seed 1 is unprofitable and has one harvested lot. | 7, 8 |
| F-08 | Low | Profit prose in `README.md` / `validity-evidence.md` drifted from the committed artifact. | 8 |
| F-09 | Info | Runtime probe unavailable (`bun` absent, mount EIO); no result fabricated. | 1-8 |
| F-10 | Info (works) | Realism path does store measured test weight; clock and ledger settlement are live. | 4, 8 |

## F-01 — Info (works) — verified nitrogen-to-cash chain

- **Evidence:** `crop-operations.ts:272` writes field `proteinInputs.proteinPct` via `barleyProteinPctFromNitrogen` (`crop-nutrients.ts:105`); `crop-completion.ts:933-952` consumes it through `maltingBarleyQuality` (`crop-quality.ts:665`); `:1091` folds `valueFactor` into `settledValueFactor`; `:1118` sets lot grade; `:1145,1186-1191` persist protein; `settledLotPriceCents` (`market-sale-paths.ts:109`) is called at `markets-tool-sell-spot.ts:398`, `logistics.ts:1064`, `market-channels.ts:573`, `markets-specialty.ts:1021`; caller prices rejected at `markets-tool-sell-spot.ts:136-143` (`CALLER_PRICING_IGNORED`) and `markets-specialty.ts:1010,1119-1122,1191-1204`.
- **Effect:** N management genuinely changes the grain's book value and the specialty premium (+150¢/bu, `market-sale-paths.ts:195`); an un-specced lot cannot mint the premium (`crop-completion.ts:953-957`, `markets-specialty.ts:1124-1141`).
- **Fix:** None required; preserve these callers when refactoring. [[lat.md/crops#Crop quality and rotation memory]]

## F-02 — Medium-High — synthetic test weight persists

- **Evidence:** `grainTestWeightBand` (`crop-quality.ts:809-828`) computes `base - 2 + clamp(cumulativeQuality,0,1)*6`, i.e. from `stand.cumulativeQuality` (`crop-completion.ts:1099`) with no combine-sample/variety input; it is written to `lot.testWeight` at `:1114`. The only independent test-weight path is realism `crop-zones.ts:878`, gated behind `--ruleset realism_v1` ([[lat.md/architecture]]).
- **Effect:** The agent's test-weight lever is not an agronomic decision — it is a deterministic function of accumulated stress, so "managing test weight" is not a distinct strategy. The light/US No. 1 bands still price correctly through `GRADE_DISCOUNTS` (`market-sale-paths.ts:22-37`).
- **Fix:** Persist a measured sample (variety + combine setting + field sample) on the harvest effect and feed it to `grainTestWeightBand`; add the measurement to `harvestReport`. [[lat.md/crops#Yield and harvest]]

## F-03 — Medium-High — no pre-sale quality-price schedule

- **Evidence:** `buildObservation` (`observe.ts:1179`) via `observe-views.ts:315-370` publishes `proteinPct`, `testWeightLbPerBu`, `gradeDiscountRate` and `netQuoteCentsPerUnit` (`observe.ts:577-593`), but no tool maps a protein band to the +150¢ malting premium / 12% feed haircut before sale. `get_malting_n_guidance` (`tools/registry/observability.ts:849-890`) publishes protein response and band, not cash.
- **Effect:** An agent must stitch together three reads to price a decision; there is no single enabling-tool hint for "band → payable price".
- **Fix:** Add a `get_quality_schedule` read-only tool combining `grainTestWeightBand`, `maltingBarleyQuality`, `GRADE_DISCOUNTS` and `MALTING_PREMIUM_CENTS_PER_BU`. [[lat.md/tool-catalog#Observation and memory]]

## F-04 — Medium — flat within-band malting factor

- **Evidence:** `maltingBarleyQuality` (`crop-quality.ts:699`) returns `clamp(1 + (11 - |protein-11|)*0.01, 0.95, 1.08)`; every protein in [8,14] hits the 1.08 ceiling. No validity calibration band asserts barley protein (`validity.md#Calibration and performance` lists B2/D2 domains only).
- **Effect:** Two in-band lots at 9.1% and 11% settle identically, removing the fine-grained protein edge the persona expects.
- **Fix:** Use a non-saturating curve (e.g. apex 1.08 with gentle tails) and register a barley-protein calibration band with `evaluateCalibrationBand`. [[lat.md/validity#Calibration and performance]]

## F-05 — Medium — dead settled-value branches

- **Evidence:** `settledLotPriceCents` (`market-sale-paths.ts:115-146`) branches on `valueCentsPerUnit`, `settledValueFactor` and `qualityIndex`, but `InventoryLotState` (`state/storage-state.ts:27-48`) has none of those fields; the sell-spot caller passes them only via optional casts (`markets-tool-sell-spot.ts:402-418`). The live branch is `valueCents/quantity` (`:134-135`).
- **Effect:** Dead code misleads auditors and future agents; quality still reaches cash through `valueCents`, so price transmission is not broken.
- **Fix:** Remove the three unreachable branches or add typed lot fields with a writer at harvest/specialty settlement. [[lat.md/enterprise-economics#Chains and sale paths]]

## F-06 — Medium — standing ignores quality

- **Evidence:** `recordSaleReputation` (`reputation.ts:154-161`) applies a flat +1 (or +2 when revenue ≥ 50,000¢) and is invoked after sales at `registry-livestock-sales.ts:877`; no caller passes grade or protein. `reputationPriceMultiplier` (`reputation.ts:61`) feeds price one-way via `market-sale-paths.ts:123-135`.
- **Effect:** A malting-quality sale cannot improve the buyer standing that later prices the agent's grain.
- **Fix:** Pass a quality signal (`lot.grade`/protein band) into the standing delta and document it in [[lat.md/community-welfare#Counterparty reputation]].

## F-07 — Medium — no quality counterfactual artifact

- **Evidence:** `docs/reference/scripted-year-baseline.json` `attempts[0]` is seed 1, `profitCents: -470673`, `profitable: false`, `harvestedCropLots: 1`; `mechanicScenarios` contains `pulse_grain_sale` but no malting/feed pair. `scripts/check-reference-year.ts` verifies flags bidirectionally (`PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1`).
- **Effect:** The full-season value of the quality edge is unproven by committed evidence.
- **Fix:** Add a seed-1 `malting_vs_feed` mechanic scenario asserting `cash` delta > 0 and commit its hash. [[lat.md/validity-evidence#Baselines]]

## F-08 — Low — documentation drift on profit figures

- **Evidence:** `README.md:3` and `lat.md/validity-evidence.md:11` state −478,835 / +945,707 / +1,469,650¢; committed artifact states −470,673 / +883,993 / +1,511,275¢ (same seed set). `agent-readiness.md:77` repeats the stale figures.
- **Effect:** An agent calibrating expectations from docs will misjudge the reference year.
- **Fix:** Regenerate the prose from the artifact (or link to it rather than copying numbers). [[lat.md/validity-evidence#Baselines]]

## F-09 — Info — runtime probe unavailable

- **Evidence:** `command -v bun` returned empty; `bun run farmbench run --driver scripted_farm_year --seed 1` → `bun: command not found`, exit 127; the shared mount produced `Input/output error` on several source reads. No probe output was fabricated.
- **Effect:** Band-gap and season value-flow claims are source/artifact-verified only; no fresh fixed-seed observation.
- **Fix:** Run the probe on a host with Bun 1.3.14 installed and attach stdout/hash to the finding. [[lat.md/validity#Nightly harness]]

## F-10 — Info (works) — realism path and settlement plumbing

- **Evidence:** `crop-zones.ts:878` calls `harvestGrade(moisture, testWeight)` on a real zone test weight; `tick.ts:26` fixes canonical system order and `systems.ts:157` assembles it; `postLedgerEntry` posts balanced cash/inventory/revenue entries in the sale handlers.
- **Effect:** The standard-ruleset synthetic measurement has a real counterpart, and the time/settlement plumbing is sound.
- **Fix:** None required. [[lat.md/simulation#Tick ordering]]

## Resolved since v1

- **v1 F-01 (caller could self-certify malting premium):** FIXED. `crop-completion.ts:953-957` forces `feed` with no persisted spec; `markets-specialty.ts:1124-1141` returns `MALTING_SPEC_REQUIRED` without `harvestReport.proteinPct`, and caller protein/moisture/germination are listed in `ignoredArgs` at `:1119-1122`.
- **v1 F-02 ("never stored on the lot" half):** FIXED. `lot.testWeight` is written at `crop-completion.ts:1114` and read by `readGrainLotQuality` (`harvest.ts:437`). The synthetic-proxy half remains open as F-02.
- **v1 F-03 (protein/test weight not observable):** FIXED. `saleableLots` publishes both at `observe-views.ts:358-363` from `readGrainLotQuality`. Only the price-schedule view remains open (F-03).
- **v1 F-07 (seed-1 scripted driver canonical-JSON crash):** FIXED. Committed artifact `docs/reference/scripted-year-baseline.json` now records seed 1 `outcome: "completed"` with a `finalHash` and a verified `profitable: false` flag; `scripts/check-reference-year.ts` enforces bidirectionally.
- **v1 F-08 ("artifact profitable vs docs unprofitable" contradiction):** FIXED in direction — docs and artifact now agree seed 1 is unprofitable. Residual numeric drift is F-08.

## Recommended fix order

1. F-02 — replace synthetic test weight with a persisted measurement (touches the core persona lever).
2. F-03 — add `get_quality_schedule` so the band is priceable before sale.
3. F-04 — calibrate a within-band protein gradient with a validity band.
4. F-07 — commit a seed-1 malting-vs-feed cash counterfactual.
5. F-05 — delete or wire the dead settled-value branches.
6. F-06 — carry grade into buyer standing.
7. F-08 — refresh profit prose from the artifact.
8. F-09 — re-run the probe on a Bun-equipped host.
