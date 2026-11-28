# Audit: irrigation-winterisation farmer (v2, re-run against current source)

**Verdict: works end-to-end; findings are naming, evidence and observability gaps, not broken mechanics.** The day-280 deadline, year-scoped status, priced close-out, deterministic Night burst, 65,000-cent settlement, physical irrigation lock and repair are all live. The prompt-named close-out `servicePivot` does **not** winterise; the real action is `winterise_irrigation`. There is still no directly priced winterisation counterfactual.

**Lens:** irrigation winterisation and frozen pipes; closing out before the freeze so a cold snap cannot burst pipes. Out of scope: water-rights allocation, crop irrigation scheduling, marketing, home life/succession.

**Method:** source-first. Intent from non-test `lat.md/*.md` + root `README.md`; behavior from direct `src/farmbench/**` reads. Evidence labels: **[source-verified]** = current source read; **[runtime-probed]** = Node 26 `--experimental-strip-types` pure-helper probe; **[committed-artifact]** = checked-in JSON/doc. No live model provider; no full CLI run (`bun` unavailable in this environment).

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Deadline](stage-2-deadline.md)
3. [Close-out action](stage-3-close-out-action.md)
4. [Cold snap](stage-4-cold-snap.md)
5. [Repair cost](stage-5-repair-cost.md)
6. [Recovery](stage-6-recovery.md)
7. [Profit](stage-7-profit.md)
8. [Findings and fixes](findings-and-fixes.md)

## Key design docs

- `lat.md/land-water.md#Irrigation hazards and frost` — deadline, burst consequence, physical gate, asymmetric pricing (6,000 vs 65,000 cents, 21-day outage).
- `lat.md/weather.md#Field weather` — night bridge that decides the burst.
- `lat.md/crop-operations.md#Agronomy charge settlement` — burst ledger posting.
- `lat.md/machinery-labor.md`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md` — service/upkeep and tool surface.

## Key source symbols (current line numbers)

`water-rights.ts#WINTERISATION_DEADLINE_DAY` (645), `#WINTERISATION_COST_CENTS` (656), `#BURST_PIPE_REPAIR_COST_CENTS` (659), `#BURST_REPAIR_WINDOW_DAYS` (662), `#winterisationStatus` (677), `#burstPipeOutcome` (709), `#applyBurstToField` (741), `#burstActive` (753), `#clearBurstFromField` (769), `#pipeBurstIrrigationGate` (795), `#hasIrrigationSystem` (816), `#applyWinteriseCompletion` (841); `agronomy-field-weather.ts` burst block (199-248); `agronomy-charges.ts#settleAgronomyCharges` (11); `water-operations.ts#servicePivot` (504); `tools/registry/field-work.ts#winterise_irrigation` (260); `tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder` (1859); `tools/registry/infrastructure.ts#repair_burst_pipe` (542); `observe-views.ts#winterisationFreezeForecast` (1289), winterisation view (1619-1635); `runner/lifecycle-drivers-environmental.ts` lens (979).

## Bottom line

- **Works:** deadline/status, priced close-out with a no-machine path, deterministic Night burst, single-authority settlement, physical lock, repair without double-charge, and observation/enabling tools.
- **Broken/missing for an agent:** `servicePivot` is the wrong close-out mental model; the counterfactual is a soil-moisture proxy; `repair_burst_pipe` does not disclose `burstUntilDay`/days remaining; the freeze predicate is duplicated; `burstCostPosted` is still read via casts.
- **Resolved since the prior run:** the "stale profitability prose" finding no longer reproduces — `lat.md/agent-readiness.md:89` now agrees with the committed artifact (all seeds unprofitable). `burstUntilDay` is now typed on field state; only `burstCostPosted` remains cast-based.
