# Stage 4 — Worst time to engage and lead-time consequences

**Verdict: Partially functional.** The lead-time queue is real and cannot be backdated, but the documented 7/14/21/28/35/42-by-tier schedule and any "tier 6" machine do not exist in the shipped catalog.

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| Exposed | Partial | Lead time is visible in `buy_machine` output after ordering, not in a pre-purchase quote; catalog values are per-machine, not by tier (ED-07). |
| Reachable | Pass | No hidden state; catalog equipment is available when `context.catalog` is present. |
| Executed | Pass (source-verified) | `buy_machine` computes an integer-day available date; `machineDelivered` gates use; Night emits a delivery notice. |
| Effective | Pass | A late order yields `availableYearIndex: 1`, unreachable inside the 365-day horizon. |
| Observable + recoverable | Pass | `get_machinery_status` reports `delivered`, `availableDay`, `availableYearIndex`, `queuePosition`; Night notice `MACHINE_DELIVERED`. |
| Settled + durable | Pass | Cash/asset post once at order time; delivery is a predicate, not a second charge. |
| Repeatable + economical | Pass | Deterministic integer-day arithmetic; no capacity ceiling invented. |

## Evidence matrix

| Element | Current reality | Source symbol (file:line) | Evidence class |
|---|---|---|---|
| Public tool / action + schema | `buy_machine {equipmentId, used?, financed?, machineId?, options?}`; exported schema admits all except `options` (ED-04) | `src/farmbench/tools/registry/machinery.ts:309-314`; `src/farmbench/tools/input-schema-fallbacks.json` | source-verified |
| Registration / availability | Phase `M/A/E`; domain `machinery`; `dry_run` injected by `DRY_RUN_DOMAINS`; no `available` predicate | `machinery.ts:312`; `src/farmbench/tools/registry.ts:198-215, 452-517` | source-verified |
| Handler | `leadTimeDays = used ? 0 : equipmentLeadTimeDays(equipment)`; available ordinal = `dayOrdinal(now) + leadTimeDays` | `machinery.ts:355, 425-429` | source-verified |
| Engine mutation | New machine stamped with `leadTimeDays`, `orderedDay`, `availableYearIndex`, `availableDay`; used machine gets condition 58 / 2000 hours and no lead fields | `machinery.ts:430-462`; `src/farmbench/engine/machinery.ts:335, 434-445` | source-verified |
| Scheduler / Night caller | `machineDelivered` gates capacity/activation; `applyDeliveryNotices` runs on Night | `src/farmbench/engine/scheduler/capacity.ts:66, 92`; `src/farmbench/tools/registry-work-order-activation.ts:131-138`; `src/farmbench/engine/machinery-system.ts:313, 843-860` | source-verified |
| Persisted state + invariants | `MachineState.availableYearIndex/availableDay` validated by `optionalDate`; `leadTimeDays` must be a non-negative integer | `src/farmbench/engine/state/invariants-foundation.ts:300-306`; `src/farmbench/engine/state/foundation-seams.ts:290-295` | source-verified |
| Observation / alert | `get_machinery_status` exposes delivered/available fields; Night notice `MACHINE_DELIVERED` once per machine id | `machinery.ts:239-300`; `machinery-system.ts:848-857` | source-verified |
| Ledger / NAV settlement | Purchase posts equipment debit / cash credit at order time regardless of delivery; NAV counts resale value immediately | `machinery.ts:463-483`; `src/farmbench/engine/scoring.ts:461-464` | source-verified |
| Lead-time source of truth | Catalog `lead_time_days` per machine; fallbacks only `specialist 28`, `T3 28`, `T2 14`, else 0 | `src/farmbench/engine/machinery.ts:340-365`; `src/farmbench/catalog/data/equipment.json` | source-verified |

## Full trace

Ordering `beet_defoliator_lifter` (42 days) on day 365 gives `dayOrdinal = 365`, available ordinal 407 → `availableYearIndex 1, availableDay 42`. `machineDelivered` compares `dayOrdinal(0,365)=365 >= 407` → false, so capacity/activation exclude it for the whole 365-day run. No caller-supplied `availableDay` or `orderDay` exists in the handler, so an order cannot be backdated to immediate delivery; used machines take the `used ? 0 : …` branch and arrive with `condition: 58`, `engineHours: 2000`.

The persona's "7/14/21/28/35/42 days by tier" is not the shipped model: the catalog stores lead time per machine (T1–T3 only; values 0, 7, 14, 21, 28, 35, 42 appear across specific items), and `equipmentLeadTimeDays` falls back to 28/28/14 for specialist/T3/T2 when a record is silent. There is no T6 tier and no tier→lead-time table. The two dates are visible after ordering and via `get_machinery_status`, but there is no pre-order quote tool that exposes lead time before cash is committed. **Finding ED-07.**
