# Findings and fixes — yard-runoff ditch-contamination farmer

**Verdict: NOT-READY for this lens.** Source-verified on the current `src/`, no tests
or runtime probe run (operator constraint). The pure helper math, the conveyance-aware
field sediment debit, Night drainage maintenance and the manure runoff-complaint path
are live. The yard-routing chain is neutralised at its only live caller and its only
output is an unpriced, unactionable notice. Severity counts: **2 High, 4 Medium, 1 Low**.

| ID | Severity | One-line finding |
|----|----------|------------------|
| F1 | High | Containment hardcoded at the only Night caller; no tool or state writes it |
| F2 | High | Routed yard has no priced consequence — notice only, no complaint/fine/standing |
| F3 | Medium | Routing booleans are caller-supplied, not state-derived; nutrient authority off |
| F4 | Medium | No yard readout: containment, ditch direction and last rain event not exposed |
| F5 | Medium | Routed mass never joins the waterway sediment/conveyance curve |
| F6 | Medium | No paired containment counterfactual or NAV evidence for the lens |
| F7 | Low | `YARD_RUNOFF_TO_DITCH` notice has no `neighbourId` or `enablingTool` |

---

## F1 [High] Containment is hardcoded at the only Night caller

- **Where:** `src/farmbench/engine/automation.ts#advanceDrainageNight:364-365`
  (`containment?.yardRunoffTowardDitch ?? false`, `containment?.contained ?? true`);
  optional input declared at `automation.ts:317-321` (`DrainageContainmentInput`) and
  forwarded by `runNightAutomations` at `automation.ts:551,557`.
- **Why:** the only live call site, `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem:2307-2314`,
  calls `runNightAutomations(state, completedClock, seed)` with no fourth argument.
  Grep finds no other caller and no tool that writes containment. Therefore
  `yardRunoffRouting` always returns `routedToDitch: false`; the whole lens is inert
  and unreachable by any agent action or seed.
- **Exact fix:** persist a `yardDrainage` seam (`contained`, `runoffTowardDitch`,
  `ditchDistanceM`, `lastRainMm`, `lastRainDay`) on farm state; derive the two booleans
  from it in `advanceDrainageNight` instead of the `?? false` / `?? true` defaults
  (retain byte-identical behavior only for a legacy absent seam); thread the real
  values from `createSchedulerSystem`; add a `manage_water_ops` action in
  `src/farmbench/tools/registry/water-operations.ts` that builds/repairs containment.
- **Evidence:** source-verified (definition, sole caller, no producers).
- **Status:** **unresolved** from the prior audit; the prompt's named high-priority
  caveat still holds.

## F2 [High] Even a routed yard has no priced consequence

- **Where:** `src/farmbench/engine/automation.ts:425-443` emits only a
  `YARD_RUNOFF_TO_DITCH` notice; no `recordNeighbourComplaint`, ledger posting,
  standing delta or cleanup charge follows. The notice has no `neighbourId` or
  `enablingTool` (contrast `appendAutomationNotice`, `automation.ts:167-193`).
- **Why:** the generic complaint machinery is live but fed by other causes:
  `community.ts#causalComplaintSignals:1259-1314` (runoff from `erosionLossKgHa > 25`
  or `manure_runoff` violations), filed by `applyCommunityComplaintEvents:1638-1737`
  via `communityComplaintsNight` (`finance/lifecycle-night.ts:15-27`, called from
  `finance-system.ts:159`). None of it reads `contaminationRisk`. Standing does reach
  NAV (`scoring.ts#environmentalQualityBreakdown.standingCents:629-651`,
  `STANDING_CENTS_PER_POINT = 400` at line 414), so the pricing endpoint exists — it is
  simply never driven by a yard route. The notice is not a complaint notice code
  (`community.ts#isComplaintNoticeCode:718-722`), so it never enters `complaintChain`
  or `communityAlerts`.
- **Exact fix:** on `effects.yardRunoff.routedToDitch`, call
  `community.ts#recordNeighbourComplaint` with `kind: 'runoff'`, magnitude
  `contaminationRisk`, `source: 'causal'`, a deterministic `recordKey`, targeting
  `WATER_SETBACK_NEIGHBOUR_ID`/`nearestSensitiveNeighbour`
  (`community.ts:913,1148-1166`); post a bounded cleanup/fine through
  `payOrAccrue(..., 'fines', cents)` behind the same key; map the notice code in
  `community.ts#complaintKindForNoticeCode:701-711` and attach `enablingTool` and
  `neighbourId`.
- **Evidence:** source-verified.
- **Status:** **unresolved** from the prior audit.

## F3 [Medium] Routing booleans are caller-supplied, not state-derived

- **Where:** `src/farmbench/engine/tile-drainage.ts#yardRunoffRouting:688-710` and
  `DrainageNightInput:713-724`; `automation.ts:349-356` (`useRunoffAuthority`).
- **Why:** `yardRunoffTowardDitch` and `contained` are plain caller booleans; no
  structure, slope or yard geometry derives them. `runoffForField`
  (`soil.ts:1394-1427`) is consulted only when `useRunoffAuthority === true`, which the
  live path never supplies, so the nutrient term never enters the risk.
- **Exact fix:** derive both booleans from persisted yard state/geometry inside the
  helper or at the `drainageNightEffects` boundary; reject caller-supplied overrides;
  enable `runoffForField` whenever routing is enabled so `phosphorusKgHa +
  potassiumKgHa` feeds `contaminationRisk` (`automation.ts:353-356`).
- **Evidence:** source-verified.
- **Status:** still present; partially covered by F1 fix.

## F4 [Medium] No yard readout for containment, ditch proximity or last rain

- **Where:** `get_drainage_status`
  (`src/farmbench/tools/registry/infrastructure.ts:953-1040`) exposes only current
  `rainMm`/`windMs` plus tile/outlet/waterway state; `get_drainage_risk`
  (`observability.ts:2449-2513`) and `get_erosion_status`
  (`observability.ts:2519-2563`) expose current precip and field runoff. Grep for
  `lastRain|lastRainEvent|rainEvents|recentWeather|precipHistory|lastPrecip` in
  `src/farmbench` returns no matches. There is no yard containment field or
  `get_yard_status` tool; `manage_water_ops` (`water-operations.ts:89-342`) has no
  containment action.
- **Why:** the agent cannot observe or express the lens's core state. Ditch proximity is
  only a weak proxy: field `distanceToWaterM` from
  `water-rights.ts#fieldSetbackDistancesFromFeatures:1503-1516` and the
  `neighbour-creek` water body at 0.4 km (`catalog/data/community/neighbours.json:40-48`).
- **Exact fix:** persist the yard seam; add `manage_water_ops action=set_yard_containment`;
  publish `yardRunoff` (containment, ditch distance, last rain event, enabling tool) in
  `get_drainage_status` and `observe.ts#buildObservation`.
- **Evidence:** source-verified.
- **Status:** new/confirmed this audit (orientation gap).

## F5 [Medium] Routed mass never joins the waterway sediment/conveyance curve

- **Where:** `tile-drainage.ts#waterwayConveyanceShare:362-366`,
  `#waterwaySedimentLossKgHa:619-637`, `#waterwaySedimentLossForField:644-659`;
  live consumer `agronomy.ts:1508-1540`; readout `observability.ts:2474-2513`.
- **Why:** the field waterway sediment term is live and conveyance-aware (a resolved
  item), but `yardRunoffRouting` is called only inside `drainageNightEffects:777-784`,
  and its result is used only to collect `routedFieldIds` for a notice
  (`automation.ts:346,373,425-443`). No routed nutrient/sediment mass is added to
  `erosionLossKgHa` or the waterway load.
- **Exact fix:** add a routed-load term to `DrainageNightEffects` from
  `runoffForField`/`yardRunoffRouting` and accumulate it in `agronomy.ts` alongside
  `waterwaySedimentLossForField` (or add an optional `routedLoadKgHa` input to that
  helper), preserving published bounds; persist it for observation.
- **Evidence:** source-verified.
- **Status:** still present; the field-sediment half is resolved (see below).

## F6 [Medium] No paired containment counterfactual or NAV evidence

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_SPECS:775+`;
  closest lenses are `neighbourLens('nuisance-complaint-farmer', ..., 95, 15, ...)`
  (1110-1113) and `soilLens('soil-erosion-runoff-farmer', ...)` (790-796) — generic
  standing and field erosion, not yard routing.
- **Why:** with no tool-built containment (F1/F4) and no priced route (F2), a
  fixed-seed wet-year contained-vs-uncontained NAV delta cannot be produced or
  committed as evidence. Runtime was not re-probed per operator constraint.
- **Exact fix:** after F1/F2, add a paired `yard_contained`/`yard_uncontained` lens
  with a standing+cleanup NAV metric and register its committed evidence in
  `#evaluateEnvironmentalLenses`.
- **Evidence:** source-verified (registry) + no runtime probe.
- **Status:** still present.

## F7 [Low] The `YARD_RUNOFF_TO_DITCH` notice is unactionable

- **Where:** `automation.ts:430-440` — notice object has `id/day/yearIndex/phase/code/message`
  only; no `neighbourId`, no `enablingTool`.
- **Why:** even if the branch fired, the agent gets no enabling tool to build containment
  and the complaint/alert layer cannot pick it up
  (`community.ts#complaintKindForNoticeCode:701-711`, `#isComplaintNoticeCode:718-722`).
- **Exact fix:** route it through `appendAutomationNotice` with
  `enablingTool: 'manage_water_ops action:set_yard_containment'` and `neighbourId`, and
  add a code mapping so it appears in `communityAlerts`/`complaintChain`.
- **Evidence:** source-verified.
- **Status:** still present.

---

## Verified working / Resolved since prior audit

These were flagged or uncertain in the prior audit and are confirmed live in current
`src/` (source-verified; no runtime re-probe):

- **Conveyance-aware sediment is consumed in live settlement.**
  `tile-drainage.ts#waterwaySedimentLossForField:644-659` discounts loss by
  `1 - 0.25 * waterwayConveyanceShare`, and `agronomy.ts:1516-1540` adds it to
  `erosionLossKgHa` and applies a nightly `applyErosionSoilDebit`. Read-only projection
  in `get_drainage_risk` (`observability.ts:2474-2513`).
- **Routing helper math is live/correct when called with real inputs.**
  `tile-drainage.ts#yardRunoffRouting:688-710` returns a bounded 0..1 risk from rain
  and nutrient load and refuses contained yards.
- **Night drainage maintenance and condition decay settle.**
  `automation.ts:384-423` posts the annual tile/waterway maintenance charge on day 1;
  `tile-drainage.ts#decayTileCondition:602-616` and `drainageNightEffects:785-789`
  persist decayed condition and trafficability gain; `setOutletBlocked` is the pure
  block/unblock seam.
- **Manure runoff complaint path is live.**
  `manure.ts:525-644` records `manure_runoff` (and escalates to `community_complaint`
  after three breaches); `community.ts#causalComplaintSignals:1275-1286` and
  `applyCommunityComplaintEvents:1698-1732` turn persisted violations into filed runoff
  complaints with standing debits; `scoring.ts#environmentalQualityBreakdown:629-651`
  prices standing into NAV.
- **Rain is deterministic and seeded.** `weather.ts#dailyWeather` /
  `weatherForStateRead` with `run-config.ts#publishWeatherSeed` gives a reproducible
  wet-year basis (but see F1/F6 — it cannot reach this lens).

## Verification notes

- No tests, CI, dispatcher probes or live model/provider calls were executed, per
  operator instruction; runtime behavior was not re-probed after remediation.
- All line numbers refer to the current files under `/workspace/farmer-bench/src/` and
  the current `lat.md/` docs as read for this audit.
- Prior report in this folder was used only as a historical lead; its F1/F2 remain
  unresolved, its "verified working" items are confirmed above, and F3-F6 are restated
  with current source evidence plus a new F7.
