# The observation-surface farmer

Audit of FarmBench under one lens: **every actionable Observation slice appears
on a seeded run, is live, observable and correct**, and names the tool that can
act on it.

- Prompt: `prompts/extra-prompts/observability/01-observation-surface-farmer.md`
- Seed under test: `--seed 1` (fixed)
- Evidence date: 2026-12-29
- Scope: agentic farming operations only; home life / succession planning excluded.

## Verdict

**PARTIAL — not yet agentic-ready.** The observation tool is exposed, routed and
callable on a fixed-seed run, the slices refresh every phase and the mechanics
behind them settle real state. Three material defects stop an AI agent from
acting on the slice:

1. The herd-care readiness row collapses every due reason into one earliest
   `dueDay`/`lastDone` pair and projects only `beddingAgeDays` (probe 03).
2. Published herd-care `due` reasons are not `husbandry_task` task names
   (`inspection` vs `inspect`, etc.); passing them straight back returns
   `VALIDATION_ERROR` (probe 09).
3. The logistics pending-input counter looks for a phantom `input_order` kind,
   so it reports `0` for a paid, undelivered input delivery (probe 02).

Several secondary gaps compound this: actionable slices such as `cashFlow`,
`pendingInputs`, `workOrders`, `ponds` and `apiary` publish no enabling tool
(probe 06), the `get_observation` tool path drops the run's catalog bundle, and
the observation cache key omits parts of a transcript entry it exposes.

## Report contents

- [verification.md](verification.md) — method, evidence classes, probe index and limitations
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes
- [01-tool-exposure.md](01-tool-exposure.md) — registry route and callability
- [02-slice-inventory.md](02-slice-inventory.md) — Observation fields vs actionable state
- [03-readiness-visibility.md](03-readiness-visibility.md) — crew and herd-care readiness
- [04-pending-inputs-and-cash-flow.md](04-pending-inputs-and-cash-flow.md) — undelivered inputs and payables
- [05-domain-slices.md](05-domain-slices.md) — active domains and their slices
- [06-enabling-tools.md](06-enabling-tools.md) — tool hints on every actionable slice
- [07-caching.md](07-caching.md) — `cachedObservation` freshness and invalidation
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md) — does the slice settle real state

## Evidence summary

| Check | Result | Class |
|---|---|---|
| `get_observation` registered and callable, seed 1 | Pass | `runtime-probed` |
| Observation top-level fields | 82 declared / 57 present at seed-1 start (62 payload keys incl. wrappers) | `source-verified` + `runtime-probed` |
| Phase refresh (`morning` → `afternoon` → `evening` → next `morning`) | Pass (hash changes each phase) | `runtime-probed` |
| Herd-care per-reason due days | Fail (collapsed to one) | `runtime-probed` |
| Herd-care reason → `husbandry_task` task mapping | Fail (3/6 vocab probes rejected) | `runtime-probed` |
| Top-level `pendingInputs` after `order_input` | Pass (1 row, due day 2) | `runtime-probed` |
| `v6.logistics.pendingInputs` count | Fail (0 while 1 delivery is pending) | `runtime-probed` |
| `cashFlow` slice present | Pass; no enabling tool on non-critical slice | `runtime-probed` |
| Active domain slices | Pass at seed 1 (`farm`, `livestock`, `machinery`, `storage`) | `runtime-probed` |
| Enabling tool hints resolve to registered tools | Partial: 129/136 resolve; 7 embed arguments | `runtime-probed` |
| `cachedObservation` fresh per new state object | Pass; in-place mutation stale (theoretical) | `runtime-probed` |
| Mechanics settle state (feed/water/order/hire) | Pass (reserves, cash, ledger, scheduled, workforce) | `runtime-probed` |
| 365-day seed-1 live dispatcher year | Not run (environment limit); committed seed-1 scripted baseline completes and is unprofitable with 0 harvested crop lots | `committed-artifact` |

## Method

- Read all non-test `lat.md` design docs plus root `README.md` first, focusing
  on `lat.md/tools.md#Observations`, `lat.md/runner-internals.md#Observation and result caching`
  and `lat.md/state-model.md#Active domains`.
- Traced each documented guarantee to a live caller in `src/farmbench/**`.
- Ran fixed-seed (`seed = "1"`) dispatcher probes under `probes/` (sources and
  captured stdout) and checked state before/after each action.
- Full 365-day live dispatcher runs were not attempted; see
  [verification.md](verification.md) for that limitation.

