# Audit — weather-spray-stop-breaches farmer (`agent-environmental-readiness-v2`)

## Verdict

**Partially ready.** Core gap: rain/wind breaches now record real violations, drift complaints and a debited rebook fee, and drift/setback physics are live — but there is no automatic mid-job stop gate, `rainfast` is still a same-day 0-or-48 synthetic flag with no post-spray efficacy revoke, and two named ticket helpers remain dead.

**Lens:** whether stop rules genuinely halt a spray job, breach pricing and drift terms are consequential, and rainfast rework is real — or advisory notices only. Fixed seed reference: `--seed 1`; no live model provider invoked.

## Stage documents

- [stage-1-orientation.md](stage-1-orientation.md) — spray ticket, stop rules, drift terms
- [stage-2-stop-rules.md](stage-2-stop-rules.md) — `weatherForSprayStop`, `sprayStopBreach`
- [stage-3-breach-pricing.md](stage-3-breach-pricing.md) — `priceSprayStopBreach`
- [stage-4-drift-term.md](stage-4-drift-term.md) — `applySprayTicketDriftTerm`, `driftDepositionFactor`
- [stage-5-job-wiring.md](stage-5-job-wiring.md) — crop-operations / crop-interventions enforcement
- [stage-6-rainfast.md](stage-6-rainfast.md) — `rainfastMet`
- [stage-7-profit.md](stage-7-profit.md) — fixed-seed reward for compliance
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and fix order

## Key design docs

- `lat.md/compliance-trade.md#Application label checks`, `lat.md/weather.md#Field weather`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md#Work-order tools`, `lat.md/simulation#Tick ordering`, `lat.md/scoring#NAV and outcomes`.

## Key source symbols

- `src/farmbench/engine/spray-ticket-terms.ts#weatherForSprayStop:226`, `#sprayStopBreach:241`, `#priceSprayStopBreach:266`, `#applySprayTicketDriftTerm:167`, `#sprayTicketDriftMultiplier:148`, `#sprayTicketReworkHours:201`
- `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` (stop wiring `:753-832`)
- `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints:215` (roll at `:288`)
- `src/farmbench/engine/weather.ts#driftDepositionFactor:1219`, `#driftSetbackDistanceM:1252`
- `src/farmbench/engine/application-constraints.ts#rainfastMet:134`, `#checkApplicationLabel:340`
- `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks:85` (synthetic rain at `:110`), `#BLOCKING_LABEL_REASONS:226`
- `src/farmbench/tools/registry/observability.ts#get_spray_stop_status:1327`
- `src/farmbench/engine/compliance.ts#recordSprayStopBreachViolations:790` (night sweep at `:251`)

## What works

- `priceSprayStopBreach` is wired at settlement: a worked-through wind/rain cutoff records a `spray_drift` violation, routes into drift complaints, emits a `SPRAY_STOP_BREACH` notice, and posts a real `SPRAY_STOP_COST_HOURS × hourly-cost` debit to `crop_protection`/`cash`; the nightly compliance sweep adds a `spray_stop_breach` violation.
- Precision ticket + wind-scaled setback + physical deposition are live: `sprayTicketDriftMultiplier` halves/quarters complaint odds, `driftSetbackDistanceM` widens with wind, and `driftDepositionFactor` measures downwind deposition into both efficacy loss and neighbour complaints.
- `get_spray_stop_status` exposes work-window status and a breach check; `spray_field` schema exposes `stopRule`, `bufferM`, `mapRef`, `rateCardId`, `readBack`, `driftOverride`, `sprayNowOverride`.

## What is broken or missing

- No automatic mid-job halt: the spray completes in full and the breach is priced afterward; the agent can only proactively `pause_work_order(reason:'weather')`. Label cuts (rainfast, wind, drift, rate) are advisory/priced-only, not blocks.
- `applySprayTicketDriftTerm` and `sprayTicketReworkHours` have no live callers; vague-ticket rework hours are never charged.
- `rainfastMet` is fed `hoursSinceRain = precipMm > 0 ? 0 : 48`; there is no post-spray rain accumulator, efficacy revoke or rework requirement.
- `buildObservation` has no `sprayStop` view; breach/cutoff state is only available through the explicit read tool.

## Method / limitations

Original docs→source→caller→schema→settlement→driver trace; read-only. Profit evidence from the committed reference baseline and driver/scenario registration; no fixed-seed dispatcher probe or live provider was run.
