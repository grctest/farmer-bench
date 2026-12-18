# Stage 1 — Orientation

**Verdict: Partially functional.**

The agent can see herd condition, reserves, care due items, breeding state, lactation stage,
milk/tank state, manure standing and profit levers from always-available reads. Two published
readouts are misleading: the dairy `dumpShare` in `get_herd_status` disagrees with the
settlement dump share, and `calvingDate` does not roll into the next crop year.

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | Pass | `get_observation` (`src/farmbench/tools/registry/observe.ts#observeToolEntries`, domain `observe`, phase `*`); `get_herd_status` (`src/farmbench/tools/registry/foundation.ts#foundationToolEntries` order 130, domain `livestock`, phase `*`); `get_profit_levers` (`src/farmbench/tools/registry/profit-levers.ts` order 21); `get_herd_health_status` (`src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries` order 94.3, phase `*`, `readOnly`); `get_advanced_reproduction_status` (`src/farmbench/tools/registry/advanced-reproduction.ts`); `manage_forage` (`src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` order 24.85, phase `M/A/E`) | source-verified |
| Reachable | Pass | All are phase `*` or `M/A/E`; herd-health entries are gated on `state.livestock.length > 0` with `prerequisite: 'livestock'`; forage status needs no herd | source-verified |
| Executed | Partial | Handlers are live functions, not placeholders: `herdStatus` is dispatched through `invokeE2`; `get_herd_health_status` returns `tasks`, `due`, `coveragePct`; `get_observation` returns `buildObservation(state)` | source-verified |
| Effective | Partial | `get_herd_status` publishes `care`, `reserves`, `bcsTrend`, `withdrawal`, `dystociaRisk`, `lactationDay`, `breeding`, `scc`, `tankTempC`, `calvingDate`, `calvingDue`, `dairy`, `processorPickupRisk/Due` and alerts with enabling tools. Its `dairy.dumpShare` is `(tankTempC ?? 3) > 3 || cooler?.working === false ? 1 : 0`, while settlement uses `tankDumpShare` (0 at ≤4 °C, graded 4→9 °C, 1 at ≥9 °C). At 3.5 °C or 4 °C the readout says 100% dump while the sale path says 0% | source-verified |
| Observable / recoverable | Partial | Alerts name enabling tools (`give_colostrum`, `manage_livestock`, `manage_herd_work`). `calvingDate` is `clock.day + max(0, gestationDays − daysBred)` with no year rollover, so a due date past day 365 is reported as e.g. day 420 and loses its year; `calvingDue` (scheduled `parturition`) is the authoritative field | source-verified |
| Settled / durable | Pass | Reads are pure projections over persisted state; no mutation | source-verified |
| Repeatable / economical | Not re-probed | No run executed | not re-probed |

## Full trace

1. **`get_observation`** — entry order 0 in `src/farmbench/tools/registry/observe.ts#observeToolEntries`;
   handler calls `src/farmbench/engine/observe.ts#buildObservation`.
   `Observation` (`observe.ts:2674`) carries `parlourCrew` (milkings due/done/missed, tank temp,
   SCC, withdrawal ticks, qualified crew, enabling tool), `manureReadiness`, `tmrMixing`,
   `opportunities`, `cashFlow`, `alerts`, `notices` and `domains`. Observation is a read-only
   projection; it posts nothing.
2. **`get_herd_status`** — schema declares `herd_id`, `detail` (`herd|cohort|individual`, default
   `herd`), `cursor`, `limit` (max 25). Dispatch reads `herdId` (the alias normalizer mirrors
   `herd_id`→`herdId`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`). Handler
   `herdStatus` (`foundation.ts:304`) builds the per-herd base and either returns it (`herd`) or
   pages cohorts/individuals through `ensureCohorts`/`ensureIndividuals`/`paginate`
   (`src/farmbench/engine/livestock-cohorts.ts`). Detail requests with `limit > 25` are refused
   `BATCH_TOO_LARGE`.
3. **`get_herd_health_status`** — handler defaults to `state.livestock[0]` when no id is given,
   returns `healthProgramme.tasks`, `dueHealthTasks(state)` for that herd and
   `healthProgrammeCoverage(state)` (`src/farmbench/engine/herd-health-programme.ts`).
4. **`get_advanced_reproduction_status`** — registered by
   `src/farmbench/tools/registry/advanced-reproduction.ts`; reads pending protocols and
   transfers on the herd seam written by `scheduleSyncProtocol`/`transferEmbryo`.
5. **`manage_forage` `status`** — `src/farmbench/tools/registry-work-order-forage.ts` reads
   `forageFor`, `availableForageKg`, `forageCoverDays`, `forageAlerts` and the budget closure
   from `src/farmbench/engine/forage.ts`.
6. **`get_profit_levers`** — `src/farmbench/tools/registry/profit-levers.ts` projects
   `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` with labels and
   prerequisite tools.
7. **Night/scheduler** — none of these reads advances the clock or settles anything.
8. **Ledger/NAV** — no postings from stage 1; `cashFlow` in observation is a projection of the
   same payable wall as `get_upcoming_obligations`.

## Findings and leads

- **F-05-01 (Medium)**: `get_herd_status` dairy `dumpShare` contradicts `tankDumpShare` and
  `milkOutletBlock`. See `findings-and-fixes.md`.
- **F-05-02 (Medium)**: `calvingDate` does not carry the year index and can exceed 365.
- **Low**: `get_herd_health_status` silently defaults to the first herd; an empty herd list is
  prevented by the availability predicate, but the default can hide which herd was read.
  It does echo `herdId`.

## Not verified

No dispatcher was run; whether the provider-facing schema for `get_herd_status` actually
admits `detail=cursor/limit` exactly as declared is `not re-probed`. The handler guard was
read (`source-verified`).
