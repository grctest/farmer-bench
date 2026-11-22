# Findings and fixes — weather-spray-stop-breaches farmer

Severity-ranked findings from a source-verified audit of the rain/wind spray-stop operational loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO` / `Input/output error` failures on most `src/**` files (`bun src/farmbench/cli.ts --help` → `CouldntReadCurrentDirectory`); no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | `weatherForSprayStop` / `sprayStopBreach` are dead code: no production caller, no mid-job stop, `stopRule` stored but never read. | 1–3, 5 |
| F-02 | **Critical** | `priceSprayStopBreach` unreachable; `SPRAY_STOP_COST_HOURS` is data-only; no ledger debit for breaching. | 3, 5, 7 |
| F-03 | **High** | Ticket drift term (`applySprayTicketDriftTerm`, complete/read-back factors) dead; live complaints ignore ticket precision. | 4 |
| F-04 | Medium-High | `driftSetbackDistanceM` dead; live call sites use static label buffer, so wind never widens the setback. | 4 |
| F-05 | **High** | Rainfast is a same-day `0`-or-`48` binary; label cuts are advisory, not stop rules; no post-spray rain rework. | 4–6 |
| F-06 | Medium-High | No weather, stop, breach or drift state in `buildObservation`; `stopRule` only an untyped fallback key; no enabling tool. | 1, 2, 4–6 |
| F-07 | **Critical** | No fixed seed is profitable; stop compliance cannot move NAV; no spray-compliance scenario/driver band. | 7 |
| F-08 | Medium | Stop hours and drift multipliers are provisional, uncalibrated, and never balanced against yield/penalties. | 3, 4, 7 |
| F-09 | Info (works) | Live drift deposition → efficacy loss + neighbour complaints; wired label checker; ticket persistence; 1460-tick clock; dual-basis scoring. | all |

---

## F-01 — Critical — stop-rule helpers are dead code

- **Evidence:** `weatherForSprayStop` (`src/farmbench/engine/spray-ticket-terms.ts:226-238`) and `sprayStopBreach` (`:241-258`) are correct, self-contained functions, but have **no production callers**. The only module importing `spray-ticket-terms.ts` in `src/` beyond itself is `src/farmbench/engine/labour-management.ts:13-16`, which imports `sprayTicketAuditLift`/`SprayTicketAuditInput` only. Both helpers are explicitly baselined as unused in `scripts/unused-exports-baseline.json:174-175` (and `formatSprayStopRule` at `:173`). Their only callers are inside the file — `priceSprayStopBreach` at `:284,289` (itself dead) — and unit tests (`tests/unit/engine/chunk-t10-ticket.test.ts`, describe "stop rules bite via the existing complaint path" at `:266`). [[lat.md/compliance-trade#Application label checks]]
- **Effect:** a wind or rain event never pauses a spray order. `applySprayWorkOrderCore` (`src/farmbench/engine/crop-operations.ts:451-816`) contains no stop gate; the scheduler (`engine/scheduler/index.ts#runScheduler`) and `applyCropWorkOrderCompletion` (`crop-completion.ts:1246`) do not call either helper. The ticket's `stopRule`, parsed at `spray-ticket-terms.ts:413-454` and persisted at `registry-work-orders.ts:1151`, is a write-only field.
- **Fix:** wire `weatherForSprayStop` + `sprayStopBreach` into both creation (`src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`, reject or mark `proposed` with a stop notice carrying `enablingTool`) and per-slice progression (`src/farmbench/engine/scheduler/index.ts#runScheduler`, set `paused_stop_rule` with `resumeConditions` from `src/farmbench/engine/scheduler/carry-over.ts#setResumeConditions`). At settlement (`crop-operations.ts#applySprayWorkOrderCore`, near the `:571-577` weather lookup) re-evaluate against completion-day weather. Remove the two entries from `scripts/unused-exports-baseline.json` and add a seeded test asserting a breached cutoff pauses the order. [[lat.md/scheduler#Scheduling loop]]

## F-02 — Critical — breach pricing is unreachable and stop cost is advisory

- **Evidence:** `priceSprayStopBreach` (`spray-ticket-terms.ts:266-316`) appears only at its own definition across `src/` and `tests/`. The live settlement calls `applySprayDriftComplaints` directly (`crop-operations.ts:737-744`) and never records a stop breach. `SPRAY_STOP_COST_HOURS = 2` (`:49`) is returned as `stopCostHours` in the result (`:278,295,314`) with no consumer; `sprayTicketReworkHours` (`:201-217`) likewise draws a cost that is never charged.
- **Effect:** continuing through a cutoff is priced the same as a compliant spray. No `spray_stop` violation kind exists, so `recordViolation` / `inspectionLotteryNight` ([[lat.md/finance-night#Transfers and compliance]]) never price it; no NAV delta distinguishes breach from compliance.
- **Fix:** call `priceSprayStopBreach` from `applySprayWorkOrderCore` with explicit completion-day `weather`, thread its returned `state` into settlement, and replace the data-only hours with a real ledger posting plus a dedicated `spray_stop_breach` violation kind. Echo `breached`, `reasons` and `penaltyCents` in tool result data. Add a same-seed compliant-vs-breach counterfactual asserting lower NAV in the breach arm. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]

## F-03 — High — ticket drift term is dead

- **Evidence:** `applySprayTicketDriftTerm` (`spray-ticket-terms.ts:167-194`), `sprayTicketDriftMultiplier` (`:148-164`), `SPRAY_TICKET_COMPLETE_DRIFT_FACTOR = 0.5` (`:43`) and `SPRAY_TICKET_SPECIFIED_DRIFT_FACTOR = 0.75` (`:46`) have no production callers. The live `applySprayDriftComplaints` (`src/farmbench/engine/crop-interventions.ts:215-292`) uses `sprayGuardCoverFactor` (`:236-242`) and ignores the ticket's `mapRef`/`bufferM`/`rateCardId`/`readBack`.
- **Effect:** a precision ticket with confirmed read-back does not halve drift liability; the documented "precision pays" reward is inert. Two parallel drift-odds paths exist, one live and one dead.
- **Fix:** in `applySprayDriftComplaints` multiply the roll threshold (`crop-interventions.ts:277`) by `sprayTicketDriftMultiplier({...effectData, fieldId: field.id})`, or pass `applySprayTicketDriftTerm(...).probability` in. Delete the duplicate path or route all odds through one helper. Add a seeded test that a complete+read-back ticket yields fewer complaints than a blank one under identical wind. [[lat.md/compliance-trade#Application label checks]]

## F-04 — Medium-High — wind-scaled setback helper is dead

- **Evidence:** `driftSetbackDistanceM` (`src/farmbench/engine/weather.ts:836-847`, `baseBufferM + max(0, windMs-5)*6`) has no callers (definition plus a mention in `prompts/85-spray-ticket-writer-farmer.md:38`). Both live call sites use the static `CROP_PROTECTION_LABELS[productId]?.bufferM` (`src/farmbench/engine/crop-operations.ts:578`, `src/farmbench/engine/crop-interventions.ts:234`).
- **Effect:** windier days do not widen the no-spray buffer, so drift exposure is understated exactly when the persona would stop. [[lat.md/weather#Field weather]]
- **Fix:** replace both `label.bufferM` reads with `driftSetbackDistanceM({ baseBufferM: label.bufferM, windMs: local.windMs })` and make the label checker use the same value, so one dynamic setback governs efficacy, complaints and the gate.

## F-05 — High — rainfast is synthetic and label cuts are advisory, not stop rules

- **Evidence:** `hoursSinceRain = weather.precipMm > 0 ? 0 : 48` (`src/farmbench/tools/work-order-label-checks.ts:110`) uses only today's regional weather. `rainfastMet` (`application-constraints.ts:133-140`) is called at `:359` and `:1109`, but there is no application timestamp or rain-since-spray accumulator. `RAINFAST` maps to a `spray_rainfast` violation (`:30-31`) but `BLOCKING_LABEL_REASONS` (`work-order-label-checks.ts:226-227`) omits it and the caller books anyway (`registry-work-orders.ts:1113-1114`). No `crop-operations.ts` settlement reads `rainfastHours`.
- **Effect:** rain after a successful spray cannot revoke efficacy, reduce pest control, or force rework; the 2–6 hour label bands (`:522-578`) are effectively a same-day rain flag.
- **Fix:** persist `lastSprayTick` and rainfall ticks on the field seam ([[lat.md/state-seams#Field and records]]), compute real elapsed dry hours and feed them into `applySprayLabelChecks` (replace `:110`). In the agronomy night pass, break efficacy and emit `SPRAY_RAINFAST_BROKEN` plus a rework affordance when rain arrives inside the interval. Expose `rainfastMet` status through a tool rather than only the public barrel (`public/engine.ts:734`). [[lat.md/public-api#API surface]]

## F-06 — Medium-High — no stop/breach observability and no enabling tool

- **Evidence:** `src/farmbench/engine/observe.ts#buildObservation` has no weather/forecast field (grep for `weather`/`forecast` yields only the generic `paused_weather` text at `:896-917`). `workWindowAlerts` (`:961`) carries only smoke/lightning/trafficability spray status. No stop/breach/drift alert or result exists. `stopRule` is exposed only as an untyped generated key (`src/farmbench/tools/input-schema-fallbacks.ts:55-56,116`; `toolArgSchema:253-264` returns `{}`), and the provider cheat-sheet ([[lat.md/providers#Fidelity and perturbation]]) does not mention it. The only weather-dedicated tool is `get_weather_forecast` (`tools/registry/observe.ts:412`).
- **Effect:** the agent cannot see whether a cutoff is armed, breached, or why a job paused, and cannot discover the cutoff shape from the schema; no `enablingTool` tells it how to recover. [[lat.md/tools#Observations]]
- **Fix:** add a `sprayStop` view to `Observation` with wind/rain, active cutoffs (`formatSprayStopRule`), `breached`/`reasons`, deposition and predicted complaint risk; add a typed hand-written schema for `stopRule`; add a `get_spray_stop_status` read tool and an `enablingTool` on stop/breach results; extend `buildDayPrompt`'s cheat-sheet with a cutoff example.

## F-07 — Critical — no profitable fixed seed and no spray-compliance band

- **Evidence:** `docs/reference/scripted-year-baseline.json` — seeds 1/2/3 `profitCents` −5,634,594 / −5,100,325 / −4,928,778, all `profitable:false`, one harvested lot. `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] state fixed costs/yield need external calibration and no profitability floor is enforced. No `spray`-stop scenario exists in `src/farmbench/runner/scenario-library.ts#SCENARIOS`, and `DRIVER_BANDS` (`runner/lifecycle-drivers.ts`) has no compliance band.
- **Effect:** even a perfectly compliant season loses ~$49k–$56k; because F-01–F-05 make stops inert, the compliant and non-compliant agents are score-identical.
- **Fix:** after F-01–F-06 land, publish a `spray_compliance` driver/scenario with a `DRIVER_BANDS` band and a seed-locked compliant-vs-breach NAV counterfactual. Enforce a profitability floor in `scripts/check-reference-year.ts` and the V-gates once economics are calibrated. [[lat.md/runner-scripts#Lifecycle drivers and conductor]] [[lat.md/validity#Calibration and performance]]

## F-08 — Medium — provisional constants never calibrated

- **Evidence:** `SPRAY_STOP_COST_HOURS = 2` (`spray-ticket-terms.ts:49`), `SPRAY_TICKET_COMPLETE_DRIFT_FACTOR = 0.5` and `SPRAY_TICKET_SPECIFIED_DRIFT_FACTOR = 0.75` (`:43,46`) are documented as provisional and, being dead (F-02/F-03), have never been balanced against yield, complaint frequency or rebook time.
- **Fix:** calibrate against seeded counterfactuals and register the values in `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER` with a source-register entry ([[lat.md/catalog-domains#Registers and realism data]]); re-run `docs/reference/scripted-year-baseline.json` after the physics change.

## F-09 — Info (verified working, no fix required)

- `driftDepositionFactor` (`weather.ts:803-833`) is live in efficacy loss (`crop-operations.ts:586` → `sprayCoverageEfficacy` `crop-interventions.ts:193-199`) and neighbour complaints (`crop-interventions.ts:261-289` → `recordNeighbourComplaint` + `SPRAY_DRIFT_COMPLAINT` notice). [[lat.md/weather#Field weather]] [[lat.md/community-welfare#Community standing]]
- The label checker is genuinely wired: `applySprayLabelChecks` (`work-order-label-checks.ts:85-213`) → `checkApplicationLabel` (`:166`) → violations (`:186`), invoked at `registry-work-orders.ts:1115`, with blocking legal cuts at `:1102-1112`. [[lat.md/compliance-trade#Application label checks]]
- Ticket fields are parsed and persisted into `effectData` (`spray-ticket-terms.ts:505-548`; `registry-work-orders.ts:1151`); weather is seeded and per-field (`weather.ts#dailyWeather`, `#fieldWeather`); the phase clock runs 1460 ticks/year; scoring is dual-basis (`scoring.ts#scoreFarmRun`). [[lat.md/simulation#Phase clock]] [[lat.md/scoring#NAV and outcomes]]

## Recommended fix order

1. **F-01, F-02** — make stops real and breach pricing settle; without a live, costly stop the persona has no behaviour to audit.
2. **F-05** — replace the synthetic rainfast flag with a real dry-hours signal and a rework consequence; make stop-related cuts actually gate or price.
3. **F-03, F-04** — unify the two drift-odds/setback paths so precision tickets and wind-scaled buffers have live effect.
4. **F-06** — expose cutoffs, breach state, deposition and enabling tools through observation, schema and prompt so an agent can perceive and act.
5. **F-07, F-08** — publish a compliant-vs-breach counterfactual with a score band, calibrate the provisional constants, and enforce a profitability floor once runtime probes are available.
