# Stage 6 — Action

## Question

Can the agent take the enabling action before the deadline and settle it in state (real mutation, not notice-only)?

## Intended contract (docs)

The deadline records carry an `enablingTool` (`src/farmbench/engine/observe.ts#DeadlineObservation:336-352`); `lat.md/tools.md#Observations:25` says a `paused_operator` alert names both `repair_machine` and `activate_work_order`, establishing the "deadline names its tool" convention. `lat.md/tool-domains.md#Schema fallbacks:31-35` promises the agent can send real handler arguments; `lat.md/land-water.md#Leases:17` documents lease notice/renewal rules.

## What works — verified real settlement

- `--seed 1` action probe (`action3.ts`): `give_lease_notice` on day 1 with `{leaseId:'home_place_40', filedDay:1}` returned `ok:true`, `timely:true`, and `get_lease_status` showed `noticeFiledDay:1`; advancing to day 186 showed `terminated:[true]` in both state and the tool view. The lease-notice action is a real state mutation settled at renewal by `lease-engine.ts#renewLeasesOnNoticeDay:1060-1149` (the day-185 pass reads the filed notice and terminates the agreement) — not a notice-only result.
- `enroll_insurance` on day 1 returned `ok:true`, `policyId:'POL-1'`, and an actual `state.insurance.policies` entry; `sign_marketing_contract` returned a real `market.contracts` entry with `deliveryDay:200`. Both actions are reachable through `invokeTool`.
- The enabling tools named by deadlines are all registered (`tools.ts` probe: `file_report`, `pay_estimated_tax`, `pay_payroll`, `file_tax_return`, `report_crop_loss`, `file_labour_compliance`, `get_safety_status`, `get_power_status`, `refuel`, `get_upcoming_obligations` — all `REGISTERED`).

## What is broken or missing for an AI agent

- **The key named deadlines do not advertise their enabling tool.** `lease_notice`, `lease_renewal`, `contract_delivery`, `insurance_sales_closing`, `insurance_acreage_report`, `insurance_premium_due` all have `"enablingTool":null` in the probe. The agent sees a dated obligation with no documented next call, while `lease_rent`, tax and compliance deadlines *do* carry one. This is an advisory-only affordance (F2).
- **`give_lease_notice` is blocked during the reflection phase.** At day 125 morning with `session.reflectionPhase === true`, `invokeTool(session,'give_lease_notice',…)` returned `{ok:false, code:'PHASE_NOT_ALLOWED', data:{phase:'reflection'}}` even though the clock phase was `morning`. The tool declares `phase:'M/A/E'` (`registry/leases.ts:850`); the dispatcher reports the effective session phase as `reflection`. The agent must spend a round on `end_day` (skipping to the next morning) before it can act — a 1-day friction that is invisible from the deadline itself. The deadline names no tool, compounding this.
- **`filedDay` is caller-controlled and backdatable.** `give_lease_notice` (`registry/leases.ts:865-872`) accepts `filedDay` with no check against the current day; the day-185 renewal treats any `filedDay <= 185` as timely (`lease-engine.ts:1075-1081`). The `feedback.ts` probe filed on day 126 and got `filedDay:126, timely:true`; an earlier probe filed on day 125 with `filedDay:1` and also got `timely:true`. An agent can therefore "meet" a notice deadline after the window has closed, making the 60-day horizon gameable (F5).
- **Provider schema for `give_lease_notice` exposes `leaseId`/`lease_id` via alias injection but omits `filedDay`** (`exportToolSchemas()` keys include `leaseId`,`lease_id` but not `filedDay`; `fallbackArgKeysFor` includes neither). The handler defaults `filedDay` to the current day, so this is a minor discoverability gap, not a blocker (F8).

## Fix

Populate `enablingTool` for every named deadline (F2). In `give_lease_notice`, reject `filedDay > state.clock.day` (and `filedDay < 1`) so timeliness is judged against the real filing day, and surface `lockedUntilPhase`/reflection guidance when a mutation is attempted in reflection. Add `filedDay` to the provider-facing schema for that tool. Add a seed-1 probe asserting a timely notice terminates the lease and a late/backdated one does not.

## Evidence citations

`--seed 1` probes `action3.ts` (`A_NOTICE`, `A_SETTLE`, `GIVE_NOTICE` PHASE_NOT_ALLOWED), `feedback.ts` (`GIVE filedDay:126`), `tools.ts`, `schema3.ts`, `contract2.ts`; `src/farmbench/tools/registry/leases.ts#give_lease_notice:847-915`, `:850`, `:865-872`; `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay:1060-1149`; `src/farmbench/engine/observe.ts#namedDeadlines:1711-1800`; `lat.md/land-water.md#Leases:17`.
