# Stage 2 — Acquisition

**Question:** Do `order_input`, `buy_machine`/`lease_machine` and the contractor boundary work for a no-hire owner, with delivery, condition/fuel, cash and owner operating hours?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| `order_input` registered | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` | source-verified | Pass |
| `buy_machine` / `lease_machine` registered at orders 44/68 | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (`tool-catalog.md:47`) | source-verified | Pass |
| `hire_contractor` additionally gated by run external-labor policy | `src/farmbench/tools/registry.ts#availableToolsForState` (`tool-catalog.md:47`) | source-verified | Pass |
| `get_contractor_market` registered | `tools/registry/machinery.ts#machineryToolEntries` (v4 fix) | source-verified | Pass |
| Delivery lead times and deposits; pending inputs | `inputsToolEntries`; `lat.md/tool-catalog.md:39` | source-verified | Pass |
| Machine condition/fuel and owner hours tracked | `engine/machinery.ts`; `tools/registry/machinery.ts` | source-verified | Pass |

## Trace

- **Tools/actions:** `order_input`, `buy_machine`, `lease_machine`, `get_machine_status`, `refuel_machine`, `get_contractor_market`, `hire_contractor` (out of persona).
- **Availability:** `hire_contractor` disappears when external labor is disabled in run config; a solo agent can avoid it by policy or by choice.
- **Handler:** catalog-priced machine purchase/lease, cash debit, machine record with condition/fuel; input order with due day.
- **Engine mutation:** `state.machinery`, `state.pendingInputs`, `finance.cashCents`.
- **Night caller:** input delivery absorption; machinery wear from `runScheduler` dispatch.
- **Observation:** machine condition/fuel in status; `pendingInputs` with due day.
- **Ledger/NAV:** purchase debit; machine resale basis in NAV.

## What works

The solo owner can buy or lease kit and inputs through ordinary public tools. Custom work is an explicit run-policy choice rather than a hidden helper, so a no-hire persona can be enforced by configuration as well as by agent discipline.

## What is broken or missing

Custom hire occupies a policy boundary: with external labor enabled, `hire_contractor` is provider-visible and can silently supplement the one-person crew, breaking the strict persona. No observation flag states whether external labor is enabled, so an agent cannot prove it has not used it. Machine purchases add owner-hours for setup that are not included in the acquisition result.

## Fix

Publish `externalLaborPolicy` in `get_action_capacity` and add `ownerSetupHours` to `buy_machine`/`lease_machine` results.

## Regression scenarios

- **Positive:** with external labor disabled, `hire_contractor` is absent from `availableToolsForState` and a solo run completes with owner-only dispatch.
- **Negative:** with external labor enabled, the tool is visible and the observation flag warns the no-hire persona not to use it.
