# Audit: irrigation-winterisation farmer (v2)

**Verdict: Ready end-to-end, with naming and evidence caveats.** The deadline, status, priced close-out, deterministic cold-snap burst, 65,000-cent settlement, physical irrigation lock, repair and observation are all live and wired in current source. The prompt's named close-out `servicePivot` is *not* winterisation (it only raises pivot uniformity); the real action is the `winterise_irrigation` work-order tool. There is no direct winterisation counterfactual — the published lens uses a soil-moisture proxy.

**Lens:** irrigation winterisation and frozen pipes; the edge is closing out before day 280 so a cold snap cannot burst pipes. Scope excludes water-rights allocation, crop irrigation scheduling and marketing.

**Method:** source-first. Intent from non-test `lat.md/*.md` + root `README.md`; behavior from direct reads of `src/farmbench/**` and a Node 26 `--experimental-strip-types` runtime probe of pure helpers (no file writes, no live model provider). Claims tagged **S** (source-verified) or **R** (runtime-probed). The deterministic CLI requires `bun`, which is not installed here, so no full 365-day run was executed; profit evidence is the committed reference artifact.

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Deadline](stage-2-deadline.md)
3. [Close-out action](stage-3-close-out-action.md)
4. [Cold snap](stage-4-cold-snap.md)
5. [Repair cost](stage-5-repair-cost.md)
6. [Recovery](stage-6-recovery.md)
7. [Profit](stage-7-profit.md)

## Key design docs

- `lat.md/land-water.md#Irrigation hazards and frost` — deadline, burst consequence, physical gate, asymmetric pricing.
- `lat.md/weather.md#Field weather` — night burst decision bridge at `agronomy-field-weather.ts#settleFieldWeatherAndSoil`.
- `lat.md/crop-operations.md#Agronomy charge settlement` — burst ledger posting.
- `lat.md/machinery-labor.md`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md` — service/upkeep and tool surface.

## Key source symbols

`src/farmbench/engine/water-rights.ts#WINTERISATION_DEADLINE_DAY` (`:645`), `#winterisationStatus` (`:677`), `#burstPipeOutcome` (`:709`), `#applyBurstToField` (`:741`), `#burstActive` (`:753`), `#clearBurstFromField` (`:769`), `#pipeBurstIrrigationGate` (`:795`), `#hasIrrigationSystem` (`:816`), `#applyWinteriseCompletion` (`:841`); `agronomy-field-weather.ts` burst block (`:199-248`); `agronomy.ts` Night stamping (`:1583-1596`); `agronomy-charges.ts#settleAgronomyCharges` (`:11`); `water-operations.ts#servicePivot` (`:504`); `tools/registry/field-work.ts#winterise_irrigation` (`:221`); `tools/registry/infrastructure.ts#get_winterisation_status` / `#repair_burst_pipe` (`:482`, `:542`).

## Bottom line

**Works:** real year-scoped deadline/status (R: `overdue@281=true`, winterised@281=false overdue); `winterise_irrigation` enforces system presence, charges 6,000 cents once and stamps the field (queued or no-machine path); deterministic Night burst charges 65,000 cents via a balanced ledger and stamps a 21-day lock; `PIPE_BURST_ACTIVE` blocks both feasibility and work-order irrigation until repair; repair clears the stamp without double-charging; status and freeze-risk fields are in `buildObservation` and three enabling tools are registered.

**Broken/missing for an agent:** `servicePivot` cannot winterise and is the wrong mental model; no direct winterisation-vs-burst counterfactual (proxy only); the committed reference year is unprofitable on all seeds, so "rewarded" is unproven at season scale.
