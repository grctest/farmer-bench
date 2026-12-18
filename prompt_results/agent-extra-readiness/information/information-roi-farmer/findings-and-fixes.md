# Findings and fixes

Severity-ranked. All findings are **source-verified** with a file/symbol pair and the live caller chain where one exists. No fixed-seed dispatcher probe and no tests were run (operator constraint), so no finding claims an observed runtime result.

## Confirmed working (not findings)

- `get_value_of_information` is a pure descriptive read (`src/farmbench/tools/registry/info-value.ts#infoValueToolEntries`, invoke returns `state` unchanged, `code: 'OK'`).
- `buy_sensor`, `subscribe`, `scout_field_visit`, `run_strip_trial` are registered in `src/farmbench/tools/registry.ts#orderedTools` (L145–L146), phase `'*'`, and post real ledger debits through `src/farmbench/tools/registry/info-common.ts#payCash` → `ledger.ts#postLedgerEntry`.
- Three decision chains are statically live: sensor → `schedule_irrigation` depth; scouting → `sprayThresholdBlock` admissibility; paid advice → ≤1% `sell_spot` quote.
- No "published helper with no live caller" was found among the named helpers: `settleStripTrialsNight` is called by `finance-system.ts#createFinanceSystem` (L189), `advanceSensorDriftNight` by `machinery-system.ts` (L682), `advanceAdviceNight` by `finance-system.ts` (L185).

---

## F1 — MEDIUM: the lens's fixed-seed paid-vs-unpaid ROI A/B does not exist

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts` ~L1765–L1784 registers `v6-paid-weather-service-farmer` with `proxyLens(lotLens(...))` over a synthetic `weather_service` lot (18,000¢ vs 0¢) — a fidelity/fee proxy, not a purchase through `subscribe`/`buy_sensor`/`scout_field_visit`/`run_strip_trial`. The other advice-shaped lenses (`cash-bid-weight-advice-farmer` ~L1138, `advice-rumour-price-signal-farmer` ~L1161, `price-forecast-farmer` ~L1157) transform market-price paths, not information purchases. `src/farmbench/engine/marketing-plan.ts#forecastCalibrationReport` and `infoValueToolEntries#get_value_of_information` are read-only (`invoke` returns `state` unchanged). Committed artifact `docs/reference/scripted-year-baseline.json` carries 120 lenses, none an information-purchase A/B.
- **Live-caller chain that would be needed:** `runner/scenario-library.ts#runLensCounterfactual` (called by `#runV6PersonaCounterfactuals`) → careful/control arms → `lensMetric` → `pass = careful−control > 0`. No spec feeds a purchase into it.
- **Why it matters:** the benchmark cannot say whether paid information beats its cost. Purchase prices are 12,000–65,000¢ (sensor), 18,000–60,000¢ (subscription), 1,500¢+25¢/acre (scout) and 5,000¢+40¢/acre/rep (trial); the settled effects are bounded (irrigation error ≤12 mm, advice sale ≤100 bps). Sign of ROI is unproven.
- **Fix:** add a `LensCounterfactualSpec` (`info-roi-farmer`) in `src/farmbench/runner/lifecycle-drivers-environmental.ts` whose paid arm invokes the four real purchase tools via `src/farmbench/runner/dispatcher.ts#invokeTool` on `--seed 1`; run it through `runner/scenario-library.ts#runLensCounterfactual` with `metric: 'nav'` and a cash twin; publish with `publishLensCounterfactual` including both terminal hashes and the decision delta (irrigation `advisedMm`, spray work-order id, advice `signalRef`). Cite the artifact from `lat.md/scoring.md#NAV and counterfactual evidence`.

## F2 — MEDIUM: strip-trial winner is written to state but no tool consumes it at settlement

- **Where:** `src/farmbench/engine/strip-trials.ts#stripTrialVarietyDecision` is called only by `#settleStripTrialsNight` (L346–L355), which writes `infoNetwork.stripTrials[].recommendedVarietyId` and `state.stripTrials[].varietyId`. Live caller: `src/farmbench/engine/finance-system.ts#createFinanceSystem` L189 → `settleStripTrialsNight`.
- **No consumer:** repo-wide grep of `stripTrials` shows reads only in `src/farmbench/tools/registry/info-economy.ts` (writer/read tool), `info-value.ts` (read), `state/types.ts` (shape) and `state/invariants-sensing-marketing-water.ts#assertStripTrials`. `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` resolves `varietyEffect.varietyId` from caller/catalog, never from `state.stripTrials`.
- **Why it matters:** the trial's cost and owner hours buy an estimate the agent can read, but nothing turns the winning variety into a changed practice or input decision; `stripTrialAlerts` even points only to `get_trial_results`, not to the action that would use it.
- **Fix:** in `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, when the caller omits a variety and a completed high-confidence trial exists for that field/crop/year, default from `state.stripTrials[].varietyId` and annotate `basis: 'strip_trial_high_confidence'`, `trialId`, `enablingTool: 'plant_field'`. In `strip-trials.ts#stripTrialAlerts`, add a `plant_field` hint when `status === 'complete'`. In `info-records.ts#toStripTrialState`, stop writing `varietyId: trial.varietyB` before a decision exists (rename to `candidateVarietyId`).

## F3 — LOW: status view omits sensor/scout/trial ownership and pricing; VOI has no discovery hint

- **Where:** `src/farmbench/engine/observe.ts#buildObservation` info slice (~L4114–L4221) publishes `availableSubscriptions`, `adviceSources`, `adviceReads`, `pendingAdvice`, `subscriptionIds`, but no owned `sensors`, scouting or trial summary. Repo-wide grep finds `get_value_of_information` only in its own file — no alert/notice/opportunity hint names it. `src/farmbench/engine/profit-opportunities.ts` lists only `subscribe` (`paid_weather_service` ~L398) among info levers; `get_profit_levers` therefore cannot advertise `buy_sensor`, `scout_field_visit` or `run_strip_trial`.
- **Why it matters:** a text-only agent cannot establish both A/B arms from one status read; it must know to call four extra read tools.
- **Fix:** add `availableSensors`, per-field `scouting`, `trials` and `enablingTool: 'get_value_of_information'` to the `info` slice (all under `ADVISORY_PROJECTION_BASIS`); add the three missing levers to `profit-opportunities.ts` beside `paid_weather_service`.

## F4 — LOW: a free field walk satisfies the same spray gate as a paid visit

- **Where:** `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock` accepts both `scout_field` and `scout_field_visit` in `enablingTools`, and `matchingScout` treats `entry.source === 'walk'` as a valid pest read (L137–L150, L165–L218). `src/farmbench/tools/registry/field-work.ts#scout_field` writes a `source: 'walk'` entry with a `treatment` decision (L916–L955); `info-economy.ts#scout_field_visit` writes a `source: 'sensor'`-quality paid entry with the same treatment shape. Live caller chain for the gate: `field-work.ts#fieldWorkToolEntries` spray invoke L418 → `sprayThresholdBlock` → `createSprayWorkOrder`.
- **Why it matters:** the paid visit buys precision, not admissibility; an agent can satisfy "scout before spray" for zero cash, weakening the paid-info ROI story.
- **Fix:** either require `entry.source === 'sensor'` (or an `uncertainty` floor) in `sprayThresholdBlock#matchingScout` and drop the free walk from `enablingTools`, or document in `lat.md/precision-agronomy.md#Scouting` that the free walk is sufficient and stop implying the paid visit gates spray.

## F5 — LOW: `get_value_of_information` has no machine-readable non-mutating marker

- **Where:** `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries` invoke (~L86–L211) returns `state` unchanged and `code:'OK'`, with only descriptive `data`. `src/farmbench/runner/dispatcher.ts#envelope` (L707–L753) emits `status/code/data/stateHash/navCents/rounds/availableTools` and no `stateChanged` for ordinary results (the field is used only for the dry-run `advance_one_day` branch at L1383–L1392).
- **Fix:** add `stateChanged: false` to the VOI `data` payload (and optionally `kind: 'advisory'` per pricing row), matching `src/farmbench/tools/dry-run.ts#invokeDryRun` so schema-driven agents can prove the read was free.

## F6 — LOW: the four purchases cannot be dry-run previewed

- **Where:** `src/farmbench/tools/registry.ts#DRY_RUN_DOMAINS` (L235+) wraps machinery, labor, markets, finance, leases, field_work, livestock, apiary, storage, operations and scheduler — not `observe`. `lat.md/tool-domains.md#Dry run` states read tools deliberately reject `dry_run`. The purchase tools live in `domain: 'observe'`.
- **Why it matters:** an agent cannot preview the cash/NAV delta of a 12,000–65,000¢ purchase before committing, even though pricing is published.
- **Fix:** wrap the four write entries individually with `src/farmbench/tools/dry-run.ts#withDryRun` rather than adding the whole `observe` domain, so `dry_run: true` returns a `DryRunPreview` on cloned state without making reads accept the flag.

## F7 — LOW: purchase/benefit accounting is asymmetric across info tools

- **Where:** `src/farmbench/tools/registry/info-common.ts#payCash` defaults to `professional_fees` (expensed immediately); `info-economy.ts#buy_sensor` passes `accountId: 'equipment'` (capitalized) while `subscribe`, `scout_field_visit` and `run_strip_trial` expense at purchase. `src/farmbench/engine/scoring.ts#sensorCapitalCents` and `info-sensors.ts#sensorResidualCents` write sensor residual down at expiry; `lat.md/information-programs.md#Sensors and subscriptions` describes prepaid 365-day subscriptions.
- **Why it matters:** an A/B that compares terminal NAV compares immediate full cost against a season of accruing benefit; subscription prepayment is not amortized.
- **Fix:** in the ROI analysis layer (not settlement), amortize prepaid subscription cost over `offer.durationDays` and disclose `professional_fees` vs `equipment` in the A/B report; optionally add a `prepaidInfoRemainingCents` advisory field via `buildObservation`'s `info` slice.

---

## Resolved since prior audit

The prior report in this folder (dated 2026-12-16) is treated as a historical lead only. Re-verification against the current checkout (2026-12-18; no git history is available in this workspace) found:

- **No prior finding was resolved in source.** F1 (trial winner), F2 (ROI unmeasured), F3 (VOI marker), F4 (free walk), F5 (accounting) all still hold; they are re-numbered F2, F1, F5, F4, F7 above with tighter file/symbol+caller evidence.
- **Newly recorded:** orientation/discovery gap (F3) and absence of dry-run previews for the four purchases (F6).
- **Confirmed still wired (not fixes, but verified):** `settleStripTrialsNight` remains called from `finance-system.ts#createFinanceSystem` L189; `advanceSensorDriftNight` from `machinery-system.ts` L682; `advanceAdviceNight` from `finance-system.ts` L185; all four purchase tools remain in `orderedTools` and `INFORMATION_DOMAIN_TOOL_NAMES`. The paid-advice → `sell_spot` cap (`ADVICE_SALE_PRICE_CAP_BPS = 100`) and the sensor → `schedule_irrigation` depth chain are present and unchanged.
- Runtime behavior was **not re-probed** and no tests were run, so no prior or new finding is claimed as an observed `--seed 1` dispatch result.
