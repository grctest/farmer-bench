# Stage 1 — Orientation

The agent needs to see a mortality event, a live disposal deadline, compliance state, and which animals are saleable culls, all through `buildObservation` and herd reads. The herd read surface is healthy, but **none of the deadstock/cull concepts are surfaced as observation fields, named deadlines or alerts**: an agent can see a herd's head count and a raw death movement, but cannot see a 24–72 h disposal deadline, a compliance flag, or a "this animal is a cull candidate" signal without reconstructing them itself.

## What works

- `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:82-87`, handler `:255`) returns herd condition, feed/water reserves, health, BCS, housing, premises, withdrawal/treatment and standstill status plus actionable alerts — including `care: careStatus(herd, state.clock)`. It is livestock-gated via `available: (state) => state.livestock.length > 0` (`src/farmbench/tools/livestock/livestock.ts:18`). [[lat.md/tool-catalog#Field and animals]]
- `get_livestock_movements` (`foundation.ts:89-95`) returns premises-ID movement records, certificates and standstill orders. Deaths are written as `appendHerdMovement(..., { kind: 'death', head, ... })` on the night tick (`src/farmbench/engine/livestock-tick.ts:1073-1085`), so a raw death event *is* observable through this read when the herd has a `care` ledger (or under `realism_v1`).
- `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation:895`) is live and aggregates herd observations (`HerdObservation[]` at `:627`, changes at `:883`) and a labelled `opportunities`/`deadlines` surface (`:1972,2098`). [[lat.md/tools#Observations]]
- `PROFIT_OPPORTUNITIES` includes a generic `herd` lever ("Feed, water and sell herd products", tool `manage_livestock`) and `livestock_processing` ("Process or send cull and market stock to processing", tool `send_to_processing`), both surfaced when a herd exists (`src/farmbench/engine/profit-opportunities.ts:132-137,151-155,359-361,372-373,488-493`). The agent is at least told that cull/processing tools exist.

## What is broken or missing for an AI agent

- **No deadstock or cull fields in observation.** `HerdObservation` (`observe.ts:268-292`) is a `Pick`/`Partial<Pick<HerdState,...>>` of id/species/head/feed/water/productUnits/health/weight/lactation/tank/shelter/daysSinceBirth plus breeding/calving/thi — there is no death count, `daysSinceDeath`, `disposalDueHours`, `compliant`, or cull-candidate flag.
- **No disposal deadline in `namedDeadlines`.** The full deadline builder (`observe.ts:2446-2690`) enumerates contracts, insurance, certification, leases, filings, payroll, safety, power and tax — but no `dead_stock`/disposal deadline, so `get_observation.deadlines` never carries an actionable `enablingTool: 'husbandry_task'` for disposal. [[lat.md/environmental-systems#Waste handling]]
- **No disposal alert.** The ~30 alert sources folded into `buildObservation` (`observe.ts:1677-1713`) include herd health, standstill/withdrawal (`zone-observability.ts:482-537`) and environmental readiness, but no `disposalAlerts`/deadstock source. The only DISPOSAL-related code is the fine path (`animal-care.ts:410-416`) and a notice written after a compounding charge (`livestock-husbandry.ts:1175-1191`), which is realism-v1-only.
- **Death records are conditional.** `livestock-tick.ts:1076-1077` writes a `death` movement only when `night && deaths > 0 && (herd.care !== undefined || realismLedger)`; in a standard run a herd with no care ledger produces attrition with no death movement, making the event invisible even through `get_livestock_movements`.
- Opportunity `herd` is generic and the opportunity slice is capped (`MAX_OPPORTUNITIES`, `observe.ts#buildObservation`), so no cull-specific, disposal-specific enabling tool is pushed to the agent.

## How to fix

1. Extend `HerdObservation` (`observe.ts:268-292`) with `deathsLast7Days`, `latestDeathDay`, `disposalDeadlineHours`, `disposalCompliant`, and `cullCandidates` (ids/head), populated from `herd.movements` and `care.recentTasks` via `disposalClock`/`deadStockCompliance`.
2. Add a `disposalAlerts(state)` source to `buildObservation` (`observe.ts:1677-1713`) that fires when a death is within/over its window, with `enablingTool: 'husbandry_task'` and `task: 'dispose'`; add a `namedDeadlines` entry (`observe.ts:2446-2690`) with kind `dead_stock_disposal`, the computed due ordinal and the 15,000c fine as `amountCents`.
3. Make death-movement recording unconditional at night (`livestock-tick.ts:1076-1077`) so standard runs surface mortality.
4. Add a `cull` opportunity with `enablingTool: 'manage_livestock'` (or `cull_livestock`) that appears when a herd has live, non-withdrawn, non-quarantined head.

## Evidence

Source-verified: `observe.ts#buildObservation:895,627,883,1972,2098,1677-1713,2446-2690`; `observe.ts:268-292`; `foundation.ts:82-95,255`; `livestock/livestock.ts:18`; `livestock-tick.ts:1073-1085`; `profit-opportunities.ts:132-155,359-361,488-493`; `zone-observability.ts:482-537`. Wiki links: [[lat.md/tools#Observations]], [[lat.md/environmental-systems#Waste handling]], [[lat.md/tool-catalog#Field and animals]]. Fixed-seed `--seed 1` probe succeeded (see folder README); it is a scripted driver and does not exercise these observation paths directly.
