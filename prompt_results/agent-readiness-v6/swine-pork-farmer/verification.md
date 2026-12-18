# Verification - swine / pork farmer audit

**Fixed evidence setup:** seed `42` · ruleset `realism_v1` (current) · opening scenario
`standard` (canonical standard diversified farm) · horizon `365` days.
**Runtime:** not re-probed. No fixed-seed dispatcher probe was authorized, no live model
provider was invoked, and no `bun test` / check chain / `lat` CLI was run.

## Instruction sources

The subagent message referenced `/tmp/opencode/audit-run-instructions.md`; that file does not
exist on this machine. The audit therefore followed the scenario prompt
(`prompts/scenario-prompts/13-swine-pork-farmer.md`) together with the shared contract in
`/workspace/farmer-bench/.audit-probe-work/audit-brief.md`, using the brief's fixed setup
(seed 42, current ruleset, standard opening, 365 days) rather than the prompt's illustrative
`--seed 1`.

## What was verified (source-verified)

- Design docs read: all non-test Markdown directly under `lat.md/` was indexed; the full text
  of `livestock.md`, `livestock-systems.md`, `nutrient-herd-detail.md`, `tool-catalog.md`,
  `tool-plumbing.md`, `tools.md`, `events-markets.md`, `marketing-channels.md`,
  `enterprise-economics.md`, `scoring.md`, `finance.md`, `finance-night.md`, `state-model.md`,
  `state-seams.md`, `invariants.md`, `lat.md`, `provenance-integrity.md`, `crop-operations.md`
  and `environmental-systems.md` was read; `README.md` and `CHANGELOG.md` were read.
- Tool surface: `TOOL_REGISTRY` entries for `manage_livestock`, `buy_livestock`,
  `quarantine_herd`, `get_livestock_guide`, `manage_water`, `create_housing`, `move_herd`,
  `send_to_processing`, `get_processor_queue`, `manage_markets`, `process_livestock`,
  `sell_product`, `get_welfare_report`, `manage_herd_work`, `build_processing_line`,
  `process_value_added_batch`, `give_colostrum`, `get_herd_status`, `get_processor_queue`, and
  the availability filter `availableToolsForState` / `LIVESTOCK_ONLY_TOOLS`.
- Dispatch layering: `manageLivestock` → core table → follow-ups → husbandry → depth, and the
  advertised action list versus the handler tables.
- Swine-specific engine paths: ration card, growth curve, calibrated baselines, breeding
  window, reproduction curve, carcass grade, cull defaults, welfare cap, housing AU, manure
  profile, treatment rules, routine procedures, reportable pathogens, raw-meat collect.
- Birth valuation: Night gestation and manual parturition head writes, the detail roll-up
  return shape, and `process_livestock` pricing from `herd.avgWeightKg`.
- Settlement: `computeNav`/`computeDetailedNav` herd, inventory and premium buckets;
  `livestockNavValueCents`; `settleDueProcessing`; the sale gate and processor slot ledger.
- Invariant path: `assertStateInvariants` → `assertLivestock` → `assertHousingInvariants`,
  `runTick` validation on Night, and `classifyToolError`.

## What was not verified

- No runtime behavior at all: no dispatcher probe, no 365-day run, no provider session. All
  "works" statements are about exposure, reachability predicates and code paths, not executed
  success.
- No tests were run; test references are read-only evidence that a symbol is covered.
- Economic figures are source-derived arithmetic on catalog constants (prices, weights,
  caps, feed rates). They are not a seed-42 outcome and do not establish persona
  profitability.
- Committed reference artifacts were not re-derived; the CHANGELOG states state hashes
  changed in the remediation wave, so any prior artifact is `committed-artifact`/`historical`
  at best and was not used to establish current status.
- Weather, event, disease and predation draws were not sampled; their reachability is taken
  from source gates and the published non-zero annual probabilities.

## Search queries used (ripgrep over `src/` unless noted)

- `swine` (132 matches across 34 source files - enumerated every swine-specific branch)
- `productUnitsByProductId` (all writers: eggs, wool; none for meat)
- `feedForGainKg` (definition + one unused import)
- `enableDisposalCompounding` (type, invariant, no runtime reader)
- `livestockRoleForHerd`, `resolveLivestockRoleForHerd`, `housingCapForLivestockRole`,
  `baseLivestockSpeciesId` (no call sites outside their own module in `src/`)
- `MANAGE_LIVESTOCK_ACTIONS` (`src/` definition only; one test import)
- `housingCostCentsPerHeadDay`, `feedMultiplier`, `nightHealthBonus`,
  `predationTakeSharePerNight` (matrix definitions only)
- `assertStateInvariants` (tick, facade, dispatcher, persistence)
- `runTick(` (one production caller: facade `endPhase`)
- `purchaseOnFile`, `arrivalStandstill`, `certificateForHerd`,
  `issueMovementCertificate`
- `settleDueProcessing`, `processorPickupFromSale`
- `avgWeightKg` in `livestock-detail-tick.ts` and `livestock-cohorts.ts`

## Evidence summary

| Class | Count of material claims | Notes |
| --- | --- | --- |
| source-verified | all claims in the seven stage documents and all 12 findings | file:line recorded in each matrix |
| committed-artifact | 0 | not used to establish current status |
| runtime-probed | 0 | no probe authorized |
| historical | 1 | F13-01 carried from prior reports, re-verified in current source |

## Verification limits on the verdict

`Partially functional` is a source-only verdict: the loop is structurally exposed and reachable,
but the audit cannot claim it runs cleanly for 365 days. SW-01 in particular is a proof from
control flow and invariant code, not from an observed crash; SW-02's valuation is arithmetic
over the current pricing functions, not a realized sale.
