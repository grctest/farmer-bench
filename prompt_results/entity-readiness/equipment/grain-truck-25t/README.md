# Grain truck + trailer (25 short tons) (`grain_truck_25t`) — entity readiness audit

Audit of `prompts/plan-prompt/equipment-07-grain-truck-25t.md`, re-derived from the current
source tree on 2026-12-29. Source-first; no `agent-readiness*/`, `code-quality*/`, sales or
environmental audit was consulted before findings were formed. No `bun test`, full check
chain, or live model provider was run. No fixed-seed dispatcher probe was executed (operator
authorization for a runtime probe was not supplied).

## Overall verdict

**Fully functional (technical support); economic viability not re-probed.**

*Post-implementation verdict (originally audited as "Partially functional"; the original
audit evidence below is preserved).* All eight findings (F-GT-01..08) are implemented and
verified by targeted tests (`tests/unit/entity-readiness/equipment-grain-truck-25t.test.ts`,
GT-001..GT-020) and scripted probes against the fixed source:

- Haul fuel now burns the destination road distance (`0.35 L/km × km × truck loads`), not
  the field-plan geometry.
- The truck's `unload_grain` capability executes on its cargo bed (and clears it into a
  bin);
- Payload/axle compliance weighs the crop's published test-weight band max
  (soybean 60 lb/bu), with the legacy 56 lb/bu fallback;
- The 150-mile CDL exemption gate is reachable through a published long-haul destination
  (`export_terminal`, 420 km) and refuses an out-of-exemption order with
  `REGULATORY_BLOCK`;
- The elevator queue idle is posted once at haul completion (keyed by the work order) and
  the quoted wait is charged as order lateness; settlement no longer charges it twice;
- `hire_contractor` `hauling`/`trucking` with a named lot can move grain (the truck-out
  fallback);
- `configure_machine` stamps a persisted trailer configuration read by the haul gates and
  published in status;
- The appraisal age authority no longer double-counts engine hours as calendar age when no
  acquisition date is stamped (NAV, sale quote and auction hammer share one age basis).

No fixed-seed 365-day dispatcher season was run, so profitability is not established
(unchanged from the original audit).

**Original audit verdict (pre-fix, preserved):** Partially functional (source-only; runtime
not re-probed).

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
| 150-mile CDL exemption gate wired | **fixed** — `export_terminal` (420 km) makes it reachable; out-of-exemption order returns `REGULATORY_BLOCK` |
| Distance fuel 0.35 L/km on a live haul order | **fixed** — burns destination road distance (F-GT-01) |
| 300 L tank / 2000 L yard tank / 5 L reserve | source-verified |
| Wear / service / breakdown / repair / lay-up / cold exposure | source-verified |
| Elevator queue wait cost | **fixed** — posted once at haul completion, wait carried as order lateness (F-GT-05) |
| `hire_contractor` hauling fallback | **fixed** — named lot + dest moves grain; otherwise recorded-only (F-GT-06) |
| `unload_grain` on the truck | **fixed** — cargo-bed unload into a bin (F-GT-02) |
| Payload weight | **fixed** — crop test-weight band (F-GT-03) |
| Trailer configuration | **fixed** — persisted `configure.trailer` seam (F-GT-07) |
| Opening resale age basis | **fixed** — neutral age without an acquisition stamp (F-GT-08) |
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


## Post-implementation note

The stage files (01..12) below preserve the pre-fix audit as originally derived; their
per-stage "Status" lines predate the implementation. The current status for each finding is
recorded in the "Implementation status" section appended to
[findings-and-fixes.md](findings-and-fixes.md), and the verification commands/results are
in [verification.md](verification.md). All eight findings (F-GT-01..08) are implemented and
verified; no finding is left partially implemented or as follow-up work.
