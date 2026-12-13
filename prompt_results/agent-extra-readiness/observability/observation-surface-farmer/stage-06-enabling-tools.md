# Stage 6 - Enabling tools

## Contract

The prompt lens: "does each actionable slice name the tool that can act on it
before the agent decides?" `lat.md/tools.md#Observations` promises that
published notices/alerts/opportunities are normalised so a text-only agent
never follows a phantom tool, and `lat.md/tools.md#Tool contracts and
perception` describes `enabling-tool-integrity.ts` as the authority.

## What works (source-verified)

Slices that name an enabling tool (source-checked examples):

| Slice | Enabling tool |
| --- | --- |
| `opportunities[*]` | `tool`, `requires`, `enablingTool` (`observe.ts:3641-3655`) |
| `parlourCrew[*]` | per-state tool (`observe-views.ts:4708-4715`) |
| `notices[*]` | `noticeEnablingTool` mapping (`observe-views.ts:4526-4540`) |
| `coop` | `enablingTool` + `prerequisite` (`observe.ts:3845-3866`) |
| `info` | `get_advice` / `subscribe` (`observe.ts:3469,3523`) |
| `regulatorStanding` | `nextEnablingTool` (`observe.ts:3880-3882`) |
| `manureReadiness` | per-section tools (`observe.ts:3239-3266`) |
| `lender` | `get_lender_status`, `pay_off_lien` (`observe.ts:3288-3315`) |
| `tmrMixing` | `mix_tmr` (`observe.ts:3375`) |
| `apiary[*].taintReadout/holdCountdown` | food-safety / apiary tools (`observe.ts:3790-3808`) |
| `storage.structures[*]` | `enablingTool` (`observe.ts:1570-1594`) |
| `contractor.bookings[*]` | `enablingTool` / `nextEnablingTool` (`observe-views.ts:4758-4770`) |
| `readiness.herdCare[*]` | `husbandry_task` (`observe-views.ts:4178`) |
| `readiness.crew[*].standingDuties[*]` | `manage_workforce` (`observe-views.ts:4085`) |
| `workOrders` / alert feeds | gate-derived tools (`observe-views.ts:4254-4340`) |

`enabling-tool-integrity.ts#validateRegisteredToolReference` is applied on the
paths that emit these hints, and `noticeEnablingTool`
(`engine/observe-alerts.ts#noticeEnablingTool`) gates notice hints through the
coverage report.

## What is broken or missing

- **F-03 (Medium) - actionable slices without an enabling tool.**
  `pendingInputs` and non-critical `cashFlow` (see Stage 4), plus `tax`
  (`observe.ts:2848-2855`; `pay_estimated_tax` / `file_tax_return` exist),
  `carryover` (`observe.ts:286-288` / `3055-3076`; paused and overdue orders
  with no `activate_work_order` hint), `reviewBacklog`
  (`observe.ts:3934-3941`; ids only), `infrastructure.winterisation`
  (`observe.ts:2667-2678`) and `finance` (`observe.ts:3692-3702`). The guarantee
  is not global.
- **F-08 (Low) - opportunities with an unvalidated tool are silently dropped.**
  `observe.ts:3641-3655` and `profit-opportunities.ts:1050-1060` both
  `flatMap` and return `[]` when validation fails. A lever disappears without a
  notice, contrary to the "normalise every hint" contract.
- **F-09 (Low) - a phantom tool can be published without an `ok` gate.**
  `obligationDeadline` returns
  `enablingTool: validateRegisteredToolReference('get_upcoming_obligations').tool`
  (`observe-alerts.ts:272-287`) without checking `.ok`, unlike
  `namedDeadlines`'s `push` (`observe-alerts.ts:526-546`). The failure union
  still carries `tool`, so a renamed tool would be advertised unvalidated.
- **F-10 (Low) - hidden tool arguments.** `mode:'delta'` and
  `includeProvenanceGapReport` are accepted but absent from the
  `get_observation` description/schema (`tools/registry/observe.ts:315-350`).

## Evidence

| Claim | Source |
| --- | --- |
| Hints normalised on named paths | `enabling-tool-integrity.ts:139-178`; `observe-alerts.ts#noticeEnablingTool` |
| Missing hints | `observe.ts:2370-2383,2848-2855,3055-3076,3934-3941` |
| Silent opportunity drop | `observe.ts:3641-3655`; `profit-opportunities.ts:1050-1060` |
| Ungated obligation hint | `observe-alerts.ts:272-287` vs `526-546` |
| Undocumented args | `tools/registry/observe.ts:315-350`; `runner/dispatcher.ts:977` |

Whether each named tool resolves the slice in a live run: **not re-probed**.
