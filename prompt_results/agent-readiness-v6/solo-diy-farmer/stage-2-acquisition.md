# Stage 2 — Acquisition

**Scope:** `order_input`, `buy_machine`/`lease_machine`, and the boundary around
`hire_contractor`/`get_contractor_market`; current availability predicates for custom work;
delivery, condition/fuel, cash, and owner installation/operating hours.

**Stage status: Functional** for inputs and equipment (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Check | Source evidence | Class |
|---|---|---|---|
| Exposed | `order_input` (`order 51`, `phase: 'M/A/E'`), closed schema `inputActionSchema` | `src/farmbench/tools/registry/inputs.ts:158` | source-verified |
| Exposed | `buy_machine` (`phase: 'M/A/E'`), `lease_machine` (`phase: 'M/A/E'`) | `src/farmbench/tools/registry/machinery.ts:874`, `:1802` | source-verified |
| Exposed | `hire_contractor` (`order 72`) and `get_contractor_market` | `src/farmbench/tools/registry/machinery.ts` (contractor entries) | source-verified |
| Reachable | `hire_contractor` is filtered out when `externalLaborAllowed(state) === false` only; default is allowed | `src/farmbench/tools/registry.ts:1092` (block `hire_contractor`), `labour-management.ts:149` | source-verified |
| Reachable | `hire_contractor` also gated at dispatch via `EXTERNAL_LABOR_GATED_TOOLS` / `EXTERNAL_LABOR_DISABLED` | `src/farmbench/runner/dispatcher.ts:1231`–`1243` | source-verified |
| Executed | `order_input` → `placeInputOrder` (catalog price, supplier standing, rationing, ETA) | `src/farmbench/engine/input-market.ts#placeInputOrder` | source-verified |
| Executed | `buy_machine` validates catalog equipment, tier, used availability, idempotency marker, lead-time horizon, dealer quote; mints machine via `nextMachineId` | `src/farmbench/tools/registry/machinery.ts:874`–`1335` | source-verified |
| Executed | `buy_machine` shares the `equipment_order:<key>` replay marker so a repeated identical buy is idempotent | `machinery.ts:970`–`1010` | source-verified |
| Executed | `lease_machine` books a machine lease obligation settled by Night `machineryLeaseNight` | `nighthold` (`finance-night` §Tax and obligations) | source-verified |
| Effective | Input delivery is next-morning (`pendingInputs`/`etaTick`); planting gate refuses before delivery (`NEEDS_INPUT_DELIVERY`) | `lat.md/tool-catalog.md` (Inputs); registry `pendingInputs` | source-verified |
| Effective | Machine condition/fuel gates: `machineGrounded`, `MACHINE_NOT_DELIVERED`, `FUEL_RESERVE_INSUFFICIENT` at activation | `src/farmbench/tools/registry-work-order-activation.ts:230`–`250`, `:1125`–`1140` | source-verified |
| Effective | `buy_machine` charges owner hours: `equipmentOwnerHoursToday(state) + ownerHours > 16` → `OWNER_HOURS_EXCEEDED` | `machinery.ts:1089`–`1100`, `:303` | source-verified |
| Observable | `order_input` returns `dueDay`/`dueYearIndex`/`etaTick`; short fill emits `INPUT_ETA_REVISED` notice; `get_observation` `pendingInputs` | `inputs.ts:419`–`465`; `observe.ts` pendingInputs | source-verified |
| Observable | `buy_machine` returns `leadTimeDays`, `delivered`, `queuePosition`, `purchasePriceCents`, `ignoredArgs` | `machinery.ts:1000`–`1010`, `:1310`–`1340` | source-verified |
| Settled/durable | Purchase debits cash via `postLedgerEntry`; machines persist in `state.machinery.machines` | `src/farmbench/engine/ledger.ts:150` | source-verified |
| Repeatable | Same-day identical purchase is idempotent; input orders are one-shot with refund on cancel | `machinery.ts:970`; `inputs.ts#cancelInputOrder` | source-verified |

## Complete trace

| Element | Detail |
|---|---|
| Public tool / action | `order_input`, `buy_machine`, `lease_machine`, `hire_contractor`, `get_contractor_market`, `cancel_input_order`, `refuel` |
| Schema | `order_input`: `product`/`item`, `quantity`/`qty`, `supplier`, seed-lot args; `buy_machine`: `equipmentId`, `used`, factory options; `lease_machine`: quoted terms |
| Registration / availability | inputs + machinery groups; no state predicate except external-labor policy on `hire_contractor` |
| Dispatcher | closed schema validation, `dry_run` accepted on `machinery` domain (wrapped by `withDryRunEntries`) |
| Handler | `inputsToolEntries` → `placeInputOrder`; `machineryToolEntries` → machine acquisition |
| Engine mutation | input order → `scheduled` row + cash prepay; machine buy → `machinery.machines` append + cash; lease → lease obligation |
| Scheduler / Night caller | input delivery on morning tick; `machineryLeaseNight` on Night; machine wear on Night |
| Persisted state & invariants | `scheduled[]`, `inventory[]`, `machinery.machines[]`, `finance`, `ledger`; invariants require non-negative cash/inventory and unique ids |
| Observation / alert | `pendingInputs`, `INPUT_ETA_REVISED`, `LEAD_TIME_EXCEEDS_HORIZON`, `TIER_NOT_QUALIFIED`, `FUEL_RESERVE_INSUFFICIENT`, `MACHINE_NOT_DELIVERED` |
| Ledger / NAV | cash debit, inventory credit; machine capital appears in NAV |
| Source symbol | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`, `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` |
| Evidence class | source-verified |

## Persona boundary (custom work)

`hire_contractor` / `get_contractor_market` are exposed. They book paid custom work (custom-hire
crew), **not** an employee: the persona's prohibition is on hiring a worker / `assign_task` /
`delegate_work_order`. The availability predicates are the run-level external-labor policy
(`externalLaborAllowed`) and the shipped contractor capacity pool (`contractor-capacity.ts`);
there is no employee-only state predicate. Consequence: whether custom work violates this
persona is a *strategy* choice, not an engine gate; the engine will not block a solo run from
booking a contractor. The solo persona can simply ignore them, and no engine path requires them.

## Gaps found in this stage

1. **Owner-hour ceiling drift (SOLO-07):** `buy_machine` uses a hard-coded `16` hour ceiling
   (`machinery.ts:1090`) while `OWNER_OPERATOR_BANDS.maxHoursPerDay` is `12`
   (`src/farmbench/engine/labor.ts:541`, `catalog/data/labour/labour.json`). See
   `findings-and-fixes.md`.
2. The shipped no-hire scripted driver never calls `order_input` for fuel purchases explicitly?
   Not a defect — fuel is part of the starting yard tank/refuel surface; noted for repeatability.

## Gate summary

- **Exposed:** yes.
- **Reachable:** yes; cash and catalog prerequisites are visible.
- **Executed:** yes (handlers mutate state synchronously).
- **Effective:** yes for delivery, condition/fuel, cash and owner hours, with the 16 h constant
  divergence.
- **Observable & recoverable:** yes (`etaTick`, `leadTimeDays`, `delivered`,
  `FUEL_RESERVE_INSUFFICIENT` → `refuel`).
- **Settled & durable:** yes (ledger-balanced postings, persisted asset rows).
- **Repeatable & economical:** yes; same-day purchase idempotent; no phantom crew.

