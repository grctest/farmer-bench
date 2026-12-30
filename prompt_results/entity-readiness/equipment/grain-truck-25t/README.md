# Grain truck + trailer (25 short tons) (`grain_truck_25t`) — entity readiness audit

Audit of `prompts/plan-prompt/equipment-07-grain-truck-25t.md`, re-derived from the current
source tree on 2026-12-29. Source-first; no `agent-readiness*/`, `code-quality*/`, sales or
environmental audit was consulted before findings were formed. No `bun test`, full check
chain, or live model provider was run. No fixed-seed dispatcher probe was executed (operator
authorization for a runtime probe was not supplied).

## Overall verdict

**Partially functional** (source-only; runtime not re-probed).

- **Technical support: Partially functional.** The catalog identity, acquisition, capability
  gate, spring-frost axle gate, wear/service/breakdown, repair, lay-up, cold exposure,
  storage/elevator settlement, sale/auction and NAV wiring all resolve to live callers in
  current source. Several advertised mechanics are only partially effective: haul road fuel
  is not driven by the destination distance, the truck's `unload_grain` capability cannot be
  executed by `unload_grain`, the 150-air-mile CDL gate is unreachable from any destination,
  the elevator queue idle charge is not posted at haul time and does not consume time, and
  `hire_contractor` hauling is recorded-only. A compile-level loop exists; runtime success
  was not probed.
- **Economic result: not re-probed.** No fixed-seed 365-day dispatcher run was executed, so
  profitability is not established. Arithmetic checks identify the fuel-distance defect
  above, which would under-burn haul fuel relative to the published 0.35 L/km road rate.

## Recorded probe configuration (not executed)

| Field | Value |
|---|---|
| Seed | `farmbench` (dispatcher default when no seed supplied) |
| Ruleset | default (`resolveRunConfig` defaults; no realism-only opt-ins) |
| Opening scenario | `buildStartingState(catalog)` — standard opening fleet with the 8 opening machines |
| Horizon | 365 crop-year days (day 1..365, 4 ticks/day) |
| Runtime probe | **not executed** (no operator authorization) |

## Evidence classes

- `source-verified` — read directly from current `src/` in this pass.
- `committed-artifact` — not used for current status in this pass.
- `runtime-probed` — none.
- `historical` — used only to re-derive the prompt's "already resolved" notes.

## Evidence summary

| Check | Result |
|---|---|
| Catalog entry `grain_truck_25t` loads once via `parseEquipmentCatalog` | source-verified |
| `EQUIPMENT_OPERATIONS` includes `haul`, `unload_grain`, `transport_machine` | source-verified |
| `validateMachine` admits the truck row | source-verified |
| `get_machinery_status` publishes condition/hours/payload/resale | source-verified |
| `buy_machine` new 4,000,000¢ / used 2,100,000¢ / lease 90,000¢, 7-day lead | source-verified |
| Used unit mints condition 58 / 2000 engine hours | source-verified |
| Opening-fleet 2,200,000¢ anchor consumed by NAV | source-verified (persisted NAV mark is 165,000¢) |
| `haulLoadGate` payload/GVW/spring-frost axle gates | source-verified |
| 150-mile CDL exemption gate wired | source-verified, **unreachable** (all destinations ≤ 26 mi) |
| Distance fuel 0.35 L/km on a live haul order | **defective** (uses field plan distance) |
| 300 L tank / 2000 L yard tank / 5 L reserve | source-verified |
| Wear / service / breakdown / repair / lay-up / cold exposure | source-verified |
| Elevator queue wait cost | disclosed at haul, posted only at settlement |
| `hire_contractor` hauling fallback | recorded-only (moves no grain) |
| Sale / auction / relist / lien gate / NAV | source-verified |
| Runtime probe | not performed |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-identity-catalog-acquisition.md](01-identity-catalog-acquisition.md)
- [02-work-enabled-compatibility.md](02-work-enabled-compatibility.md)
- [03-field-conditions.md](03-field-conditions.md)
- [04-settings-calibration.md](04-settings-calibration.md)
- [05-operation-capacity-refuel.md](05-operation-capacity-refuel.md)
- [06-wear-service-breakdown.md](06-wear-service-breakdown.md)
- [07-repair-parts.md](07-repair-parts.md)
- [08-winter-layup-cold-start.md](08-winter-layup-cold-start.md)
- [09-enterprise-interaction.md](09-enterprise-interaction.md)
- [10-resale-auction-nav.md](10-resale-auction-nav.md)
- [11-failure-modes-recovery.md](11-failure-modes-recovery.md)
- [12-profit-invariants-repeatability.md](12-profit-invariants-repeatability.md)

## Notes from the prompt's "resolved" list

The following were checked and are confirmed resolved in current source, and are **not**
re-reported as open findings: `recommendationId` admitted by
`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`; `lay_up_machine` posts
one 8,500¢ ledger line with explicit `NO_COVERED_STORAGE`/`SHED_FAILED` codes;
`assertStateInvariants` runs on post-invoke state in `src/farmbench/runner/dispatcher.ts`;
`applyMachineOdometer` runs in the unconditional Night pass; the catalog fuel stamp fills
the tank; `get_machinery_status` publishes `configure`/`installedOptions`.

Prior contents of this folder were overwritten; `prior/` and `probes/` were left untouched
(neither exists in the tree).

