# Stage 1 - Orientation

- Status: **works, with partial disclosure**.
- Evidence: **source-verified** + **runtime-probed** (seed 1, day-150 clock, `bun /tmp/opencode/agri-probe.ts`).
- Symbols inspected: `src/farmbench/engine/diversified-enterprises.ts#AGRITOURISM_OFFERINGS`
  (32-73), `#hostAgritourism` (545-679), `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`
  (148-186, 421-559), `src/farmbench/engine/programs.ts#nonCropCoverageForAgritourism` (1129-1153),
  `src/farmbench/tools/registry/observe.ts#observeToolEntries` (order 29 `get_insurance_status`),
  `src/farmbench/engine/profit-opportunities.ts` (196-201, 584-586, 871-874).
- Docs: `lat.md/enterprise-economics.md#Diversified enterprises`,
  `lat.md/tool-catalog.md#Community, events, and diversification`,
  `lat.md/information-programs.md#Insurance`.

## The loop as designed

1. `get_enterprise_status` (order 136, phase `*`) reports the diversified enterprise state and the
   published offering catalogue.
2. `enroll_non_crop_policy` (order 32.1) registers a policy on a real machine, equipment item or
   structure; `get_insurance_status` (order 29) decodes it.
3. `offer_agritourism` (order 130, phase `M/A/E`) hosts one event inside the offering season. It
   checks heads, season, non-crop cover, the daily 80-head / 8-owner-hour caps and the 40-event
   record cap, then posts revenue and labour and adjusts neighbour standing.
4. `get_enterprise_status` shows the resulting event rows; the observation carries only counts.

## What works

- The offering catalogue is a closed, published table of four offerings (`u_pick`,
  `farm_tours`, `school_visits`, `harvest_dinner`) with price per head, labour minutes per head,
  per-offering head cap, season window and standing delta. It is returned verbatim by
  `get_enterprise_status` (probe: `status.offerings ["u_pick","farm_tours","school_visits","harvest_dinner"]`).
- The offer tool is genuinely registered and reachable: the probe dispatched
  `offer_agritourism` and got real settlements (`host60.code "OK"`).
- `get_enterprise_status` also publishes energy economics, digester status and the
  decommission-liability total beside the offerings, so the agent has one diversified readout.
- The refusal path names the enabling tool where one exists: `INSURANCE_REQUIRED` carries
  `enablingTool: "enroll_non_crop_policy"` (probe), `NO_ENERGY_SITES` names
  `convert_field_to_energy`, and digester preconditions name `build_digester`.

## What is broken or missing for an AI agent

1. **No season-open readout.** `get_enterprise_status` returns the static windows but never says
   which offerings are open today (probe: `status.hasSeasonToday false`). The agent must compare
   the offering window with the clock itself, and there is no notice or opportunity entry when a
   season opens.
2. **No liability requirement or coverage verdict.** Nothing in the status payload states the
   per-head exposure (`AGRITOURISM_LIABILITY_CENTS_PER_HEAD` = 25,000c) or whether current cover
   is sufficient (probe: `status.hasPolicyGate false`; the string `liability` does not appear in
   the status data). The agent only learns the requirement from the `INSURANCE_REQUIRED`
   refusal, and `get_insurance_status` does not publish the agritourism requirement either.
3. **No remaining-capacity readout.** The daily 80-head and 8-owner-hour caps
   (`MAX_AGRITOURISM_HEADS_PER_DAY`, `MAX_AGRITOURISM_OWNER_HOURS_PER_DAY`) and today's booked
   values appear only inside a `CAPACITY_EXCEEDED` refusal (probe:
   `{"bookedHeads":80,"maxHeadsPerDay":80,"ownerHours":0.1,"maxOwnerHoursPerDay":8}`).
4. **Discovery deadlock on the observation.** `opportunityRelevance` returns 0 for agritourism
   until `extendedSystems.diversified` already exists
   (`profit-opportunities.ts:759`, `:871-874`), so the observation never surfaces the lever
   before the first diversified action. The read-only `get_profit_levers` tool is the only
   discovery path, and its `available` flag ignores season and policy (`:584-586`).
5. **Success is under-reported.** `offer_agritourism` returns only `revenueCents`
   (`diversification.ts:170-178`; `hostAgritourism` has no success `data`), so the labour cost
   actually paid and the standing delta are invisible in the result. The observation publishes
   counts only (`observe.ts:3034-3035`, `:4590-4596`), not the event rows.

## Fix

- In `get_enterprise_status` (`diversification.ts:421-559`) add per offering `openToday`,
  `daysRemaining`, `remainingHeadsToday`, `remainingOwnerHoursToday`, `requiredLiabilityCents`
  for a requested or maximum headcount, `policyCoverageOk` and `enablingTool`
  (`enroll_non_crop_policy` when cover is short).
- Return `labourCostCents`, `standingDelta`, `standingFactor` and the policy id used from
  `hostAgritourism` (or the tool wrapper) on success.
- Give `agritourism` a non-zero `opportunityRelevance` when the season is open or the farm has
  fields/livestock, and make `opportunityAvailable` consult season and cover (or label it
  `available: 'conditional'`).
- Publish the event rows (bounded) in the `diversified` observation slice instead of only counts.
