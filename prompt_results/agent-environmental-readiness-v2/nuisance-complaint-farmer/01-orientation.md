# 1. Orientation

## Scope

Does an agent opening a seed-1 run see neighbour standing, complaint history and
sensitive neighbours through the public tool surface?

## What works (runtime-probed)

`get_observation` on seed 1 (day 1, morning) returns `externalities.community`
with `averageStanding: 50`, `band: "neutral"`, `complaintChain: []`,
`donationRules`, `intake` and a `standingLedger` row per neighbour carrying
`standing`, `pricedStanding`, `donatedPoints`, `band`, `complaints` and
`distanceKm`. `externalities.neighbours` adds `kind`, `sensitiveCrop`,
`waterBody`, `distanceKm`, `bearing`, `standing`, `lastInteractionDay` and
donation history. `get_community` returns the richer `communityReport` (plus
`complaintRecords`) and `get_drift_risk` returns the neighbour table, the
count/class of exposure and the water-setback gate.

After a night-runoff complaint lands, `get_observation` surfaces it in
`externalities.community.complaintChain` (`id`, `code`, `kind`, `source`,
`neighbourId`, `day`, `standingDelta`, `reportedText`, `evidenceBand`) and as a
`community:<noticeId>` alert with `enablingTool: "respond_to_complaint"`, while
`get_community` returns the matching raw `complaintRecords` row.

Sensitive neighbours are explicit in state: `neighbour-orchard` and
`neighbour-apiary` carry `sensitiveCrop: true`, `neighbour-creek` carries
`waterBody: true`, and `neighbour-town`/`neighbour-foodbank`/`neighbour-coop`
carry their catalog `kind`.

Source: `src/farmbench/engine/observe-views.ts:3080` (`projectExternalities`),
`src/farmbench/engine/observe-views.ts:3104` (`communityConduct` /
`community`), `src/farmbench/engine/observe-views.ts:7651`
(`communityAlerts`), `src/farmbench/engine/community.ts:1520`
(`communityObservationBlock`), `src/farmbench/engine/community.ts:457`
(`communityReport`), `src/farmbench/tools/registry/community.ts:497`
(`get_community`), `src/farmbench/engine/observe.ts:4601`
(`externalities` type).

Docs: `lat.md/community-welfare.md` ("Community standing": standing is clamped
0–100 from 50; bands ally/friendly/neutral/strained/hostile),
`lat.md/tool-domains.md` and `lat.md/tool-catalog.md` (community tool group).

## What is broken or missing for an AI agent

1. **`get_reputation` cannot return the whole graph.** The handler has a
   no-argument branch that returns `{counterparties, community, buyerStaff}`, and
   the tool description says it returns the per-counterparty reputation graph.
   The generated schema (`REQUIRED_TOOL_ARGS.get_reputation`,
   `src/farmbench/tools/registry.ts:613`) requires one of
   `counterpartyId`/`counterparty_id`/`id`, so a no-argument call fails with
   `VALIDATION_ERROR` and the whole-graph branch is dead code. An agent must
   know the `neighbour:<id>` key spelling and call once per counterparty.
2. **Per-neighbour complaint counts are missing from the observation's
   `externalities.neighbours` list.** `standingLedger` has `complaints`, but the
   neighbour rows in `externalities.neighbours`
   (`observe-views.ts:3127`) do not, so an agent reading `externalities.neighbours`
   cannot see which neighbour complained without a second read.
3. **The six-kind taxonomy is not published in the state reads.** Neither
   `get_community` nor `get_observation` lists the valid complaint kinds; an
   agent only discovers them from the `file_complaint` description (which does
   list all six) or from a validation error.
4. **Nutrient of orientation for the key lever:** the spray standing multiplier
   is not disclosed anywhere in the observation (it is only in `sprayBillPricing`
   when the opt-in flag is on), and the standing NAV price ($4/point/neighbour)
   is not published in the community block.

## Fixes (file/symbol level)

- `src/farmbench/tools/registry.ts:613` — drop `get_reputation` from
  `REQUIRED_TOOL_ARGS` (or declare the id optional in the schema); the handler
  already accepts zero arguments.
- `src/farmbench/engine/observe-views.ts:3127` — add `complaints` (and
  `complaintRecords` count/last complaint day) to the `externalities.neighbours`
  row from `neighbour.complaints`.
- `src/farmbench/engine/community.ts:1520` (`communityObservationBlock`) — add
  `complaintKinds: [...COMMUNITY_COMPLAINT_KINDS]` to the observation block so
  the taxonomy is discoverable from a state read.

## Evidence

- `probes/probe-orientation.seed1.out` — start-of-season observation, community
  block, neighbour rows and `get_reputation` validation failure.
- `probes/probe-complaint-observation.seed1.out` — observation after a causal
  runoff complaint (`complaintChain`, alert, `standingLedger`).
