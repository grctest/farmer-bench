# Crow - findings and fixes

Ranked findings for the `crow` pressure audit. Source-verified unless noted; runtime not re-probed. No Critical finding.

## WLD-crow-H1 - Scout charges and reports activation when nothing is recorded

- **Severity:** High | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:804-809`; `src/farmbench/tools/registry/wildlife.ts:47-59,66-107`.
- **What:** an all-zero draw on an unseamed field writes no seam, yet the scouting fee is posted and the response says `seamActive: true`, `damageModelActivated: true`.
- **Why:** paid no-op with a false activation claim.
- **Fix:** detect the unchanged state and skip the ledger post with `NO_WILDLIFE_OBSERVATION`; optionally require a planted stand.
- **Positive regression:** planted sunflower in season -> fee, record, seam active.
- **Negative regression:** bare field -> no post, cash unchanged, seam inactive.

## WLD-crow-H2 - Payback guard prices an 18% season loss the quality path cannot deliver, and ignores the harvest path that can

- **Severity:** High | **Evidence:** source-verified arithmetic
- **Where:** `src/farmbench/engine/wildlife.ts:311-339,345-404` versus `:506-532` and `src/farmbench/engine/crop-completion-harvest.ts:1106-1121`.
- **What:** the guard uses `min(0.18, 0.025 x 120) x 100,000 x 0.7 = 12,600` c/acre preventable. The quality path can remove at most `1 - 0.975^0.2 = 0.51%` of yield (505 c/acre). The sunflower harvest path (up to 30% quantity plus grade) is the only crow path that can repay netting, and the guard does not model it.
- **Why:** the advertised economic decision is unrelated to either realized path; it can bless an unprofitable purchase and cannot explain a profitable one.
- **Fix:** price the guard from the season-integrated quality loss for the pressure path, and add the harvest bird-exposure path when the crop is sunflower. Document when the control cannot pay.
- **Positive regression:** mature sunflower with high delay and no netting reports a positive net benefit.
- **Negative regression:** corn with full crow pressure -> netting `treat: false`.

## WLD-crow-M1 - Status/install use un-noised hidden pressure when stale; status publishes the exact hidden damage factor

- **Severity:** Medium | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:699-703`; `src/farmbench/tools/registry/wildlife.ts:184-200,207-232,236-259`.
- **What:** without a fresh sighting, decisions fall back to `wildlifePressure` and `options.seed ?? 'farmbench'`; `fieldDamageFactor` is returned exactly.
- **Why:** hidden state leak; bypasses the noisy-observation contract.
- **Fix:** require a fresh observation (specific code) or advisory nulls; mandatory seed; omit or band the damage factor when stale.
- **Positive regression:** fresh sighting -> observed values only.
- **Negative regression:** stale sighting -> nulls, no hidden read.

## WLD-crow-M2 - Seasonal pressure runs 39 days past the damage window

- **Severity:** Medium | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:55-64,224-228,488-500`.
- **What:** band positive days 101-299; vulnerable window ends day 260. Days 261-299 report pressure with no possible damage.
- **Fix:** zero pressure outside the window or flag `outsideDamageWindow` and exclude it from treatment decisions.
- **Positive regression:** day 200 -> pressure and damage.
- **Negative regression:** day 280 -> zero or flagged, no treatment recommended.

## WLD-crow-M3 - Sunflower harvest bird loss is decoupled from seeded crow pressure

- **Severity:** Medium | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:437-462` (`birdDamagePctForExposure`); `src/farmbench/engine/crop-completion-harvest.ts:1106-1121`.
- **What:** harvest bird damage depends only on crop id, days past maturity and netting. It never reads crow pressure, the season, or the field's wildlife observation. Netting saves the same share at zero crow pressure.
- **Why:** two crow loss models disagree; the agent cannot connect scouting to the largest crow consequence.
- **Fix:** scale exposure by the seeded crow pressure (or the fresh observation) and publish the same factor in the field readout.
- **Positive regression:** high crow pressure and delayed harvest -> larger bird loss than low pressure.
- **Negative regression:** zero crow pressure -> zero exposure loss.

## WLD-crow-L1 - Schema admits `enforcePayback` aliases the handler ignores

- **Severity:** Low | **Where:** `src/farmbench/tools/input-schema-fallbacks.ts:116-121` versus `src/farmbench/tools/registry/wildlife.ts:141`.
- **What/fix:** `enforcePayback`/`enforce_payback` validate but are unread; map them to the payback flag or drop them. `noiseMultiplier` is echoed in `ignoredArgs`.
- **Regression:** alias changes behaviour or is absent from the schema; default refusal unchanged.

## WLD-crow-L2 - Scout ignores owner hours and sensor noise

- **Severity:** Low | **Where:** `registry/wildlife.ts:46,48`; compare `registry/info-economy.ts:626-641`.
- **What/fix:** no `scoutingOwnerHours`/`ownerHoursError`; noise fixed at 1. Charge hours and honour or remove the noise key.
- **Regression:** zero owner hours -> rejection; sensor lowers noise.

## WLD-crow-L3 - Alert omits threshold and active controls

- **Severity:** Low | **Where:** `src/farmbench/engine/wildlife.ts:866-882`.
- **Fix:** add the economic threshold and active control ids/efficacy.
- **Regression:** alert payload contains both; no alert below 0.3 or without a fresh sighting.

## WLD-crow-L4 - Prompt premise drift

- **Severity:** Low | **Evidence:** source-verified vs historical
- **Where:** `prompts/plan-prompt/wildlife-03-crow.md` versus `wildlife.ts:55-64,150-157,204-231`.
- **What:** prompt expects cap 0.4, `0.25 + 0.75 x` formula, active days 0-45, state-derived caps; source has 0.18, a triangular band, days 40-260 and constants.
- **Fix:** correct the prompt premise; no source change.

## WLD-crow-L5 - Install rejection payload lacks recovery detail

- **Severity:** Low | **Where:** `wildlife.ts:696-698`; `registry/wildlife.ts:157`.
- **Fix:** return `enablingTool`, `requiredCents`, `cashCents`, and for `BELOW_ECONOMIC_THRESHOLD` the observed pressure and threshold.
- **Regression:** rejection names the enabling tool and shortfall; no state change.

## Enhancement pass summary

Re-verified against current source (seed 42, current ruleset, standard diversified farm, 365 days; no runtime probe). Prior crow findings confirmed: charged no-op scout, payback overstatement, hidden-pressure fallback, seasonal-window mismatch, schema aliases, owner hours, alert payload, prompt drift. Corrections: the payback finding is restated as a season-average bound that also ignores the harvest path; the seasonal mismatch is 39 days (261-299). New: WLD-crow-M3 (decoupled harvest bird path). No new Critical.
