# The bulk milk tank (FarmBench individual-entity audit)

Static, source-first audit of the `bulk_tank` machine ("Bulk milk tank (2000 L)")
against `prompts/plan-prompt/equipment-13-bulk-milk-tank.md`.
Re-derived on 2026-12-29 from the current tree; no source, test, catalog, config
or `lat.md/` file was modified.

## Verdict

**Fully functional (technical support)** — every finding from the 2026-12-29
audit is now implemented and verified; none is blocked or deferred.

- **Technical support:** the `bulk_tank` construct-capable specialist asset is
  end to end: catalog identity, published costs and 14-day lead, acquisition and
  leasing with a thermostat calibration stamp at delivery, herd binding and a
  real `manage_dairy action=unbind_tank`, live 2,000 L capacity enforcement with
  a `TANK_FULL` notice and ledger loss, cooling physics with freeze floor, wear,
  100 h service and breakdown, repair, lay-up and cold start, live fill/headroom
  observation/status, dumped-milk loss accounting, and calendar-age resale,
  auction and NAV. All ten original findings are closed with regression coverage
  in `tests/unit/entity-readiness/equipment-bulk-milk-tank.test.ts`.
- **Economic result:** **not re-probed**. No fixed-seed 365-day dispatcher run
  was executed (the prompt does not authorise runtime probing without explicit
  operator approval). No profitability claim is made.

### Original audit verdict (2026-12-29, retained as evidence)

> **Partially functional** — the construct-capable specialist asset existed, could
> be bought or leased with the published costs and 14-day lead, could be bound
> to a dairy herd, ran live cooling physics with real ambient/temperature state,
> could dump milk at 9 °C with a ledger loss, could be repaired, laid up and
> sold, and its resale value and temperature persisted in NAV and state. Six
> gaps stopped the loop from being fully closed: a fresh tank started
> thermostatically "lapsed" (60% cooler capacity), capacity over-run was
> silently truncated instead of refused, the warm-tank notices pointed at the
> wrong enabling tools, there was no way to unbind a tank and a lease return
> stranded the herd, the tank never accrued hours so its 100 h/500 km service
> and breakdown clocks were dead, and tank headroom was absent from the primary
> observation and stale in `get_machinery_status`.

Each of those gaps is now implemented; see
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-01-01)
for the per-finding files, symbols and test evidence.

## Evidence classes used

- `source-verified` — read from current `src/` and `lat.md/` on 2026-12-29.
- `committed-artifact` — the committed test in
  `tests/unit/entity-readiness/equipment-bulk-milk-tank.test.ts` and
  `tests/unit/engine/livestock-tank-gate.test.ts` (dated evidence, not proof).
- `historical` — prior reports in this folder were replaced; only their finding
  IDs where re-confirmed are mentioned.
- `runtime-probed` — none.

## Recorded scenario (for evidence only)

- Seed: none fixed (no probe executed).
- Ruleset: `realism_v1` (the only ruleset, `resolveRunConfig`).
- Opening scenario: `buildStartingState` (no bulk tank; 40-acre starting lease).
- Horizon: 365 days / 4 phase ticks per day (source-only).

## Key findings

| Id | Severity | Summary |
|---|---|---|
| F-TANK-01 | High | Freshly delivered/leased bulk tank has no `thermostat` calibration stamp, so it starts at 60% cooler capacity and dumps milk unless the agent discovers and pays for `calibrate_equipment kind=thermostat`. |
| F-TANK-02 | Medium | Tank capacity over-run is silently truncated in `finalizeHerdTick`; `TANK_FULL` only fires when existing occupancy is already above capacity, so a single bound herd can never see the refusal. |
| F-TANK-03 | Medium | `NOTICE_TOOL_BY_CODE` maps `WARM_TANK` to `manage_storage` and `COOLER_FAILURE` to `repair_infrastructure_asset`, contradicting the dairy alert's `manage_dairy`. |
| F-TANK-04 | Medium | No unbind path; lease expiry removes the tank and leaves `tankMachineId` dangling, permanently blocking collection (`COOLER_UNAVAILABLE`). |
| F-TANK-05 | Medium | Tank never accrues engine hours or odometer; `schedule_maintenance` always returns `SERVICE_NOT_DUE` and `breakdownHazard`/`rollBreakdown` never fire for the tank. |
| F-TANK-06 | Medium | Tank fill/headroom is missing from `buildObservation`; `get_machinery_status` reports the stale collect-time `herd.bulkTankUsedL` instead of live `bulkTankOccupancyLitres`. |
| F-TANK-07 | Low | Dumped-milk ledger entry debits `losses` and credits `livestock_sales`, netting to zero P&L. |
| F-TANK-08 | Low | `nextTankTempC` can drive the tank below 0 °C in winter ambient with no freeze consequence. |
| F-TANK-09 | Low | Two authorities for the 2,000 L capacity (`tank.milkCapacityL` and hard-coded `BULK_TANK_CAPACITY_L`) can drift. |

Full detail, fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).

## Report index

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
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
