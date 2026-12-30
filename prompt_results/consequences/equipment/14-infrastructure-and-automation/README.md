# Consequence audit — infrastructure and automation

Source-first consequence audit for `prompts/consequences/equipment/14-infrastructure-and-automation.md`.
Re-derived from the current tree on 2026-12-28. No source, tests, catalogs, config or `lat.md/` files were modified.

## Scope

Durable infrastructure (`InfrastructureAssetState` rows in `INFRASTRUCTURE_ASSET_KINDS`: `ditch`, `culvert`, `lane`, `field_entrance`, `fence`, `gate`, `barn`, `silo`, `grain_bin`, `well`, `pump`, `generator`, `flower_cooler`), capital automation (`AUTOMATION_ASSET_KINDS`), sensing (`SENSOR_CATALOG`, installed sensors, drift and recalibration), power (`PowerState`, grid outage, generator and transfer switch), energy sites (`solar`, `wind`) and the digester (`buildDigester`/`settleBiogasRevenue`). Crops, livestock, water rights, markets and finance are coupling paths only.

## Run identity

| Parameter | Value |
|---|---|
| Seed | `1` (repeat seeds `2`, `3`; 730 days for year-boundary) |
| Ruleset | `standard` |
| Opening scenario | standard 365-day farm (`scenario.ts`, opening structures incl. `perimeter_fence`, `grain_bin`, `silo`) |
| Observability / detail | `full` / `herd` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days (730 for year-boundary) |
| `realism_v1` for zone/grid sensing | Recorded as required; sensors and automation are standard-path features, not gated on `realism_v1` |

Runtime was **not re-probed** (no minimal fixed-seed dispatcher probe was authorized). All claims below are `source-verified` unless explicitly marked.

## Evidence classes

- **source-verified** — read directly in current `src/` and `lat.md/` on 2026-12-28 (all material claims in this report).
- **committed-artifact** — not used as proof; no golden/reference artifact is asserted here.
- **runtime-probed** — none. No fixed-seed dispatcher run, test, lint, typecheck or `lat check` was executed.
- **historical** — prior `prompt_results/` used only as a lead register; see `findings-and-fixes.md#resolved-since-prior-audit`.

## Verdict

**Partially functional** (technical) with the **economic result not verifiable** without a probe.

- Technical: the main durable-infrastructure, automation, sensor-drift and power-outage chains are live and stateful, with real paid recovery and once-only ledger settlement. Two material consequence paths are **not** wired: failed `fence`/`gate` assets do not reach livestock escape/predation, and on-farm energy sites do not deliver power or stop automation on a shortfall.
- Economic: unverified. No probe was run, so price/NAV magnitudes and the net profitability of upkeep vs. neglect are source-derived only.

### Gate roll-up

| Gate | Result |
|---|---|
| 1. Triggerable and reachable | Partially functional |
| 2. Immediate and stateful | Functional |
| 3. Progressive and bounded | Functional |
| 4. Propagating | Partially functional |
| 5. Persistent | Functional |
| 6. Observable and actionable | Partially functional |
| 7. Recoverable at real cost | Partially functional |
| 8. Valued and refused correctly | Partially functional |
| 9. Settled and durable | Functional |
| 10. Repeatable and economical | Functional (code paths); economics not verifiable |

### Per-asset coverage roll-up

| Asset class | Deferred maintenance | Spread | Persistence | Observation | Paid recovery | Compliance/refusal | Valuation |
|---|---|---|---|---|---|---|---|
| Ditch / culvert | Yes | Partial (runoff stamps feed flood bonus only; farm-bounded) | Yes | Yes (due/failed notices; no outlet-block alert) | Yes (`repair_infrastructure_asset`, `manage_water_ops action:unblock`) | No neighbour/water-body compliance | Yes (condition/repair write-down) |
| Lane / field entrance | Yes | Yes (`infrastructureBlocksField`) | Yes | Yes | Yes | Field work gated | Yes |
| Fence / gate | Yes | **No** — does not reach predation/escape (theft only) | Yes | Due/failed notices | Yes | Theft exposure only | Yes |
| Well / pump | Yes | Yes (irrigation order gate, stock water, nightly notice) | Yes | Yes | Yes | Irrigation refused `IRRIGATION_ASSET_FAILED` | Yes |
| Generator | Yes | Yes (power/automation) | Yes | Yes (`lowGeneratorReserveAlert`, `OUTAGE_FUEL_EXHAUSTED`) | Yes (`refuel_generator`, `repair_infrastructure_asset`) | Backup refused when failed/≤20% | Yes (infrastructure NAV) |
| Automation controls | Yes (`chargeAutomationAnnualMaintenance`, `serviceAutomationAsset`) | Yes (feed/milk/irrigation/drying/ventilation) | Yes | Yes (`automationAssetConditionAlerts`) | Yes | Rules bind only serviced, powered assets | Yes (`automationCapitalCents`) |
| Sensors | Yes (drift, expiry) | Advice + irrigation depth; not NAV | Yes | Yes (`SENSOR_DRIFT_DUE`, `get_sensors`) | Yes (`recalibrate_sensor`; no resale) | No refusal of decisions; full NAV until expiry | Partial (drift does not reduce residual) |
| Energy sites / digester | Partial (no annual maintenance for solar/wind sites) | No (does not feed `powerAvailable`) | Yes | Partial (settlement is tool/manual for digester) | Yes (`retire_enterprise`) | Lien gate on settlement | Yes (structure residual + decommission payable) |

## Caveats

- No runtime probe: all order-of-operations statements are read from source, not observed from a tick.
- `predationRisk` was inspected with and without the optional `state` argument; only guardian herds change the result, not fence/gate assets.
- The prior report was a static-reference stub; it is not evidence of any behavior. See `findings-and-fixes.md`.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md)
- [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md)
- [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md)
- [gate-04-propagating.md](gate-04-propagating.md)
- [gate-05-persistent.md](gate-05-persistent.md)
- [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md)
- [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md)
- [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md)
- [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md)
- [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)
