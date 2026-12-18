# Stage 1 — Orientation

**Question:** does status expose the two published bands, committed acres and the day-90 and day-120 duties?

## What the design promises

`lat.md/land-water.md#Reconsidered land enterprises` says `LAND_ENTERPRISES` publishes annual payment bands and restrictions, the tool group is `enroll_land_enterprise`, `terminate_land_enterprise`, `get_land_enterprise_status` and `honour_land_enterprise_duty`, and `landEnterpriseAlerts` reports live duties. `lat.md/tool-catalog.md#Crop and animal expansion` lists the group under the expansion tools. `lat.md/simulation.md#Phase clock` fixes the 4-phase/365-day clock, and `lat.md/scheduler.md#Work orders` describes the work-order path the enterprise does not use.

## What exists

- `src/farmbench/engine/land-enterprises.ts#LAND_ENTERPRISES` (lines 59-78): exactly two bands, `conservation_easement` at 6,500 c/ac (`restrictsCropping: true`, duty day 120, payment day 30, account `gov_payments`) and `hunting_lease` at 2,500 c/ac (`restrictsCropping: false`, duty day 90, payment day 60, account `other_income`).
- `#publishedLandEnterpriseBands` (81-103) adds `earlyExitClawbackShare` 0.2 and `paymentAuthority: 'enrollment'`.
- `#landEnterpriseStatusView` (745-773) returns enrollments, cycles, alerts, bands, valid kinds, clawback previews and `enrolledAcresByField` with `croppableAcres`.
- `src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries` (19-140) registers the four actions; status is order 160, phase `'*'`, `readOnly: true`.
- The status view is also always inside the observation through `src/farmbench/engine/observe.ts#v6ObservationViews` (`landEnterprise`, attached at line 712 and the `v6` object at line 4599).

Fixed-seed probe (seed `1`, opening):

```
status: OK, bands: 2, validKinds: [conservation_easement, hunting_lease], enrollments: 0
opening: 1 field F-001 (40 ac) on leased parcel home_place_40; cash 10,000,000c
```

## What works

- The two bands, both duty days (120/90), both payment days (30/60), the clawback share and the payment authority are all published in one readout, with no hidden numbers.
- Committed acres are reported per field (`enrolledAcresByField`, `croppableAcres`), and active duties are reported both as enrollment records and as severity-ranked alerts with an `enablingTool`.
- The status tool is phase-free and read-only, so an agent can orient at any phase, including Night and reflection.

## What is broken or missing

1. **Three of the four tools are outside the text prompt's tool list.** In the fixed-seed opening, `availableToolsForState` returns **511** tools for the morning phase, while `src/farmbench/providers/prompt.ts#MAX_PROMPT_TOOL_NAMES` (line 217) caps the prompt at **200** names; the four land-enterprise tools are at registry **indices 500-503**. A probe of the real `buildDayPrompt` output shows the opening `Available tools:` line contains `enroll_land_enterprise` (it enters through `#visibleToolNames` because `visibleProfitOpportunities` emits the `land_enterprise` lever for any farm with fields, even at relevance 0) but **not** `terminate_land_enterprise`, `honour_land_enterprise_duty` or `get_land_enterprise_status`. After enrolling a hunting lease, `honour_land_enterprise_duty` appears (its duty alert is actionable), but terminate and status still never appear. `#EXPANSION_TOOL_NAMES` (236-268) names none of them, and at Night the status tool is index 218 of 222. The discovery read `get_profit_levers` is itself absent from the 200-name line, so a text-only caller can start an enrollment but has no visible route to the lever list, the status tool or the exit tool.
2. **The empty-state card names no action.** `#landEnterpriseAlerts` returns nothing at opening, the bands carry no `enablingTool`, and the observation card does not name `enroll_land_enterprise`. The only pointer (`case 'land_enterprise'` at `profit-opportunities.ts:795`) emits the lever at relevance 0 until an enrollment exists; `get_profit_levers` shows it last.
3. **`landEnterpriseOpportunityRelevance` is dead in production.** `src/farmbench/engine/land-enterprises.ts#landEnterpriseOpportunityRelevance` (802-814) was written to score 30 when a plantable field exists with no enrollment, but its only caller is `tests/unit/w3-land-water.test.ts`; `profit-opportunities.ts` never imports it and uses the enrollment-only check instead.
4. **The dashboard desk view drops `cycles`.** `src/_elysia/app/src/sessions/observation.ts#landEnterpriseDeskView` (2057-2185) projects enrollments/alerts/bands/previews/acres but not the termination history the agent status tool returns.

## How to fix

- Add `enroll_land_enterprise`, `terminate_land_enterprise`, `honour_land_enterprise_duty` and `get_land_enterprise_status` to `EXPANSION_TOOL_NAMES` in `src/farmbench/providers/prompt.ts`, or call `landEnterpriseOpportunityRelevance` from `opportunityRelevance` in `src/farmbench/engine/profit-opportunities.ts` so the lever is visible before enrollment and its tool is front-loaded.
- Give the empty-state land-enterprise view an `enablingTool: 'enroll_land_enterprise'` (e.g. a low-severity discovery alert in `#landEnterpriseAlerts` when no enrollment exists and a field is enrollable).
- Wire `landEnterpriseOpportunityRelevance` into the `land_enterprise` case instead of the enrollment-only check.
- Project `cycles` through `landEnterpriseDeskView`.

## Evidence

- `src/farmbench/providers/prompt.ts#visibleToolNames`, `#MAX_PROMPT_TOOL_NAMES`, `#EXPANSION_TOOL_NAMES`.
- `src/farmbench/engine/land-enterprises.ts#landEnterpriseStatusView`, `#landEnterpriseAlerts`, `#landEnterpriseOpportunityRelevance`.
- `src/farmbench/engine/profit-opportunities.ts` (`land_enterprise` cases at 215-219, 588, 795-799, 956).
- Fixed-seed tool probe (seed `1`): morning 511 tools / cap 200 / land tools at registry indices 500-503; night 222 tools / status at 218.
- Fixed-seed `buildDayPrompt` probe (seed `1`): opening lists `enroll_land_enterprise` only; after enrolling a hunting lease it lists `enroll_land_enterprise` and `honour_land_enterprise_duty`; `terminate_land_enterprise` and `get_land_enterprise_status` are absent in both.
