# Verification - resilient power and automation

## Fixed setup

- Seed: 42 (recorded; no run executed)
- Ruleset: `realism_v1` (sole ruleset)
- Opening scenario: default single-mode run (1 m zones/grid, individual livestock detail, standard difficulty)
- Horizon: 365 days
- Runtime: **not re-probed** (no app, dispatcher probe, test suite or model provider was run)

## What was verified (source-verified)

| Query | Result |
| --- | --- |
| `grep -n "export function" power-system.ts` | `generatorInfrastructureFactor:124`, `generatorUsable:136`, `installedAutomationLoadKw:159`, `generatorReserveHoursForState:177`, `derivePowerAvailabilityFactor:196`, `powerAvailable:236`, `reportGridOutage:248`, `generatorBurnForNight:334`, `generatorNightFuelLitres:349`, `advancePowerNight:363`, `installGenerator:477` |
| `read power-system.ts:90-540` | bounds, burn, notices, ledger postings, install/clear semantics |
| `grep runNightAutomations src/` | Night caller `scheduler/index.ts:2236-2245` |
| `read automation.ts:498-823` | rule evaluation, stale cancel, power gates, proposed vs active orders |
| `read carry-over.ts:640-835` | autoResumeDecision ordering, operator-pause hold, cancel pricing |
| `grep allowOperatorResume src/` | `carry-over.ts:632`, `:741`; `scheduler/index.ts:1858`; `scheduler.ts:1542` |
| `read scheduler/index.ts:1640-1900` | weather/zone resume pass, breakdown-only operator resume pass |
| `read automation-assets.ts:149-260, 530-640` | buy/service/sell, unique ids, residual proceeds, generator clearing |
| `read scoring.ts:372-407, 717-723, 848-860, 1085-1110` | residual capital, power bucket, NAV assembly, haircuts |
| `grep failedInfrastructureKinds/failedStorageSpoilageFactor src/` | `housing.ts:594`, `field-work-irrigation-gates.ts:46`, `market-system.ts:642`, `storage.ts:2427` |
| `read infrastructure.ts:139-390, 730-813` | registration cost, inspect/repair, refuel |

## What was not verified

- Registry/schema/dispatcher parity for every power and automation tool.
- Whether `applyResumeCancel`'s sunk-cost booking can double-charge work already paid at order start.
- Sensor purchase and `get_nav_breakdown` internals beyond their registry entries.
- Any 365-day run, repeated-outage arm or no-backup control.

## Environment limitations

- None encountered (no mount EIO on any path read).

## Evidence summary

- 0 Critical, 0 High, 2 Medium (P-39-01, P-39-02), 2 Low (P-39-03, P-39-04).
- M-39-1: not reproducible as described at current `generatorUsable`.
- Overall verdict: **Partially functional**.
- Economic result: **not verifiable** without an authorized fixed-seed run.
