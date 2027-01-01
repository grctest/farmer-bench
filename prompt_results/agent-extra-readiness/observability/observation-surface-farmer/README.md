# The observation-surface farmer

Audit of FarmBench under one lens: **every actionable Observation slice appears
on a seeded run, is live, observable and correct**, and names the tool that can
act on it.

- Prompt: `prompts/extra-prompts/observability/01-observation-surface-farmer.md`
- Seed under test: `--seed 1` (fixed)
- Evidence date: 2026-12-29
- Scope: agentic farming operations only; home life / succession planning excluded.

## Verdict

**IMPLEMENTED — the observation surface is agentic-ready on the tested surface.**
The observation tool is exposed, routed and callable on a fixed-seed run, the
slices refresh every phase, the mechanics behind them settle real state, and
all findings from the original audit are fixed and verified:

- Herd-care readiness now publishes a per-reason `reasons[]` projection with
  each reason's due day, mapped `husbandry_task` task, and enabling tool, while
  keeping the scalar earliest `dueDay` for compatibility (F-01).
- Published care reasons have a `CARE_REASON_TASK` vocabulary and
  `husbandry_task` accepts them as aliases (F-02).
- `v6.logistics.pendingInputs` counts `input_delivery`/`fuel_delivery` and
  names `get_input_market` (F-03).
- Actionable slices publish enabling tools: `cashFlow`, `pendingInputs`,
  `workOrders`, `capacity`, `finance`, `ponds`, `apiary`, and `readiness.crew`
  (F-04).
- `get_observation` forwards the run catalog bundle and no longer resets a
  previously bound bundle (F-05).
- Argument-embedded hints emit bare tool ids with structured actions/args and
  `parseToolReference` splits key/value arguments (F-06).
- The observation cache key covers the exposed transcript fields, and in-place
  state mutation invalidates the identity-keyed cache (F-07, F-08).
- The capability map covers every active domain including `farm` and `bees`
  (F-09), and `get_observation` shares the prompt's transcript and NAV shape
  (F-10).

Regression coverage lives in
`tests/unit/engine/observation-surface-farmer.test.ts`; see
[findings-and-fixes.md](findings-and-fixes.md) for the implementation status
table and the commands run.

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

