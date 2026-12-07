# Stage 2 — Market timing

`hire_worker` (`action=hire`, phase `M/A/E`) exposing role, candidate index, season phase, skill, wage, shift, reliability, certifications and comp aliases, with seeded pool selection, surge pricing, ledger posting, headcount/duplicate guards and binding of the selected candidate.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `hire_worker` once (`src/farmbench/tools/registry/labor.ts:312-318`); `available: externalLaborAllowed` |
| Reachable | Pass | `externalLaborAllowed` unless run config disables (`labour-management.ts:154-156`) |
| Executed | Pass | handler validates role, index bounds, skill band, wage band, certifications, headcount, duplicate id (`labor.ts:319-624`) |
| Effective | Partial | declared reliability/no-show are caller-authored without a market ceiling (finding H-02) |
| Observable | Pass | response echoes market candidate, wage basis, surge, `ignoredArgs` (`labor.ts:693-725`) |
| Settled | Pass | hiring cost posted to labor/cash once (`:657-690`), cash updated |
| Repeatable | Pass | seeded weekly pool; duplicate worker id refused |

## Per-stage trace

- **Tool / schema:** `hire_worker`; `get_hire_market` for discovery.
- **Registration / availability:** labor registry; `available: externalLaborAllowed`.
- **Handler:** `hire_worker` invoke (`labor.ts:319`).
- **Engine mutation:** `hireWorker`, worker seam (`upsertWorkerSeam`), ledger, cash, labour-management counters.
- **Scheduler / Night caller:** hired hands feed capacity (`scheduler/capacity.ts#capacityResourcesForState`); Night updates pay/morale.
- **Persisted state / invariants:** workers, worker seams, ledger/cash; `assertFoundationSeams`.
- **Observation / alert:** response fields and `rampDaysRemaining`.
- **Ledger / NAV:** one debit to `labor`, credit to `cash`.
- **Source symbols:** `[[src/farmbench/tools/registry/labor.ts#laborToolEntries]]`, `[[src/farmbench/engine/labour-management.ts#hiringCostCents]]`, `[[src/farmbench/engine/labour-management.ts#hireSurgeMultiplier]]`.
- **Evidence class:** source-verified.

## Key observations

- Candidate index is clamped to the pool (`labor.ts:384-386`), so out-of-range indices silently select the nearest slot rather than erroring.
- Skill declared without an index is capped by the week's market maximum (`:401-422`) and the discarded value is echoed in `ignoredArgs`.
- Reliability and no-show are only range-checked (`:516-551`); see H-02.
- `seasonPhase` is caller-supplied and drives both surge pricing and pool depth (`:359-361`, `:573`); the response echoes the clock-derived phase when they differ but still prices on the caller's.

**Stage verdict: Partially functional.**
