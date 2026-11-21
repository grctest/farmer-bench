# Stage 1 — Orientation

The agent must discover what diversified enterprises exist, what gates them and what the farm can afford before acting. This stage checks the five orientation tools named in the brief plus what `buildObservation` surfaces.

## Intended behavior

`lat.md/tool-catalog.md#Tool catalog#Info, compliance, and systems` says `get_profit_levers` publishes a read-only list of revenue/cost-saving levers **with prerequisite tool names**. `lat.md/tools.md#Agent tools#Observations` says the observation carries a bounded `opportunities` list (up to four) from the same catalog, each with `tool`/`label`/`requires`, plus state-backed contract, insurance, certification, lease and compliance deadlines on a 60-day horizon and a 14-day payable/cash-runway view. `lat.md/enterprise-economics.md#Enterprise economics#Diversified enterprises` names `get_enterprise_status` as the status read; `lat.md/finance.md#Finance and capital#Obligations, tax, and bankruptcy` says `get_upcoming_obligations` aggregates the payable wall and the same items feed `Observation.cashFlow` each round.

## What works now

- All five orientation tools are registered and callable and return real data via `invokeTool`:
  - `get_enterprise_status` (`src/farmbench/tools/registry/diversification.ts:162-184`) returns `{ diversified: { events, energySites, digesters }, offerings: AGRITOURISM_OFFERINGS }` — on a fresh seed-1 run, empty collections plus the full catalogue.
  - `get_upcoming_obligations` (`src/farmbench/tools/registry/finance.ts`) returns a horizon-sorted payable wall — seed-1 day 1 reports a 450,000¢ lease-rent installment.
  - `get_nav_breakdown` (`src/farmbench/tools/registry/observability.ts`) returns the full breakdown — seed-1 opening 27,486,000¢ (cash 10,000,000¢, machinery 10,630,000¢, structures 6,500,000¢, inventory 308,000¢).
  - `get_profit_levers` (`src/farmbench/tools/registry/profit-levers.ts:13-44`) lists the diversified levers with tool names, including `agritourism → offer_agritourism` with `requires: 'non-crop cover above 20 heads'` (`src/farmbench/engine/profit-opportunities.ts:113-117`).
  - `get_non_crop_insurance` now **reads the enrolled non-crop policy** by `policyId` from `programsState.applications` (`src/farmbench/tools/registry/insurance.ts:470-548`, using `findNonCropPolicy`/`policyActive`); before enrollment the probe returns `UNKNOWN_POLICY`, i.e. it is a status read, not the v1 what-if calculator. `get_insurance_status` also decodes and lists non-crop policies (`src/farmbench/tools/registry/observe.ts:1045-1099`).
- `buildObservation` now populates `opportunities` with `id`/`tool`/`label`/`requires` (`src/farmbench/engine/observe.ts:28-29, 841-848`), a `deadlines` array (`observe.ts:34-35, 714-726, 922, 1267-1404`) and `cashFlow` (`observe.ts:369-376, 795-830`). This is the "observation deadlines" fix from implementation-status.md (Wave A).
- Provider-facing fallback schemas now merge `COMMON_TOOL_ARG_KEYS` into every tool (`src/farmbench/tools/input-schema-fallbacks.ts:24-151`), so `focus` is advertised for `get_profit_levers` even though the per-tool JSON entry is absent. Verified: `fallbackArgKeysFor('get_profit_levers')` includes `focus` (`lat.md/tool-domains.md#Tool domains#Schema fallbacks`).

## What is broken or missing now

- **DA-9 (NEW, Medium): diversified levers are invisible in the default observation.** `buildObservation` slices only the first `MAX_OBSERVED_OPPORTUNITIES = 4` (`observe.ts:29, 841-848`), but `PROFIT_OPPORTUNITIES` places `agritourism` (17), `energy` (18) and `digester` (19) after many other levers (`src/farmbench/engine/profit-opportunities.ts:15-142`). The seed-1 probe reported `OPPORTUNITIES = ["crop", "value_added_line", "direct_sale", "perennial"]` — none of the diversified levers. An agent that relies on the observation never discovers the diversification tree; only an explicit `get_profit_levers` call reveals it.
- **No diversified status in the observation.** The `Observation` interface (`observe.ts:353-430`) has no `diversified` section; to see hostings, energy sites or digesters the agent must spend a round on `get_enterprise_status`.
- **DA-10 (NEW, Low): non-crop renewal deadline is not surfaced.** `namedDeadlines` pushes deadlines only for `state.insurance?.policies` (crop policies) at `observe.ts:1319-1341`; the enrolled non-crop policy's `renewalDay` (which triggers a premium and possible lapse, `src/farmbench/engine/non-crop-insurance.ts:376-467`) never appears in `deadlines`. The seed-1 probe returned `DEADLINES = []`.
- **Round-budget trap unchanged.** Morning allows 5 rounds (`src/farmbench/engine/clock.ts:20-27`); the five orientation reads consumed it — the probe's subsequent `get_observation` reported `phase: 'afternoon'`. Reads are not free and there is no batched orientation tool.
- **DA-6 (residual):** the `INSURANCE_REQUIRED` result from `offer_agritourism` still carries only `{ offeringId }` (`src/farmbench/tools/registry/diversification.ts:44-50`), so the orientation lever's `requires` string is the only clue about the enabling policy tool.

## Exact fixes

1. In `src/farmbench/engine/profit-opportunities.ts`, order diversified levers ahead of generic ones (or add a `diversified` category), or in `src/farmbench/engine/observe.ts#buildObservation` surface a dedicated `diversified` view alongside the four opportunities so the levers reach the agent without an extra round.
2. Extend `namedDeadlines` (`observe.ts:1270-1404`) to iterate `decodeNonCropPolicy` entries from `programsState.applications` and push an `insurance_non_crop_renewal` deadline using `policy.renewalDay` and `reEnrolledDay` from `nonCropReEnrolledDay`.
3. Add a `diversified` block to the `Observation` interface driven by `state.extendedSystems?.diversified` (`observe.ts:353-430`, `src/farmbench/engine/diversified-enterprises.ts:115-120`).
4. Add `enablingTool: 'enroll_non_crop_policy'` to the agritourism failure data (see stage 2).
5. Optionally provide a batched `get_orientation` read or raise morning `maxRounds` (currently 5 at `clock.ts:26`).

**Evidence:** seed-1 orientation probe (`get_enterprise_status`, `get_non_crop_insurance`, `get_upcoming_obligations`, `get_nav_breakdown`, `get_profit_levers`, `get_observation`); `fallbackArgKeysFor` check. See [findings-and-fixes.md](findings-and-fixes.md) DA-9, DA-10, DA-6.
