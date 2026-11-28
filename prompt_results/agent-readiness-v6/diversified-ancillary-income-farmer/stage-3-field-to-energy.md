# Stage 3 — Field-to-energy

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope

`convert_field_to_energy`, `settle_energy_contracts`, `sell_power_export` or `settle_power_export`; field eligibility, capital/structure/NAV, crop-development exclusion, weather-derived revenue, once-per-year settlement, decommissioning liability and canonical export tool vs alias.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | conversion/settlement/export tools registered once each (canonical + alias). | source-verified |
| Reachable | Eligible field; capital and structure prerequisites. | source-verified |
| Executed | `convertFieldToEnergy`/`settleEnergyContracts`/`settlePowerExport` mutate state. | source-verified |
| Effective | Caller-independent `powerExportQuoteCents`; meter truth; annual idempotency. | source-verified |
| Observable/recoverable | `get_power_status` discloses sites and contracts. | source-verified |
| Settled/durable | Capital/contract postings once; decommission liability recorded. | source-verified |
| Repeatable/economical | One canonical export settlement; alias shares the same engine (no double settlement). | source-verified |

## Complete trace

- **Public tool / action and schema:** `convert_field_to_energy`, `settle_energy_contracts`, `sell_power_export`/`settle_power_export`.
- **Registration and availability predicate:** `diversificationToolEntries`; field eligibility.
- **Handler:** `convertFieldToEnergy` posts capital and structure; `settleEnergyContracts`/`settlePowerExport` settle annual revenue.
- **Engine mutation:** Energy site and field energy use persist; crop development excluded.
- **Scheduler / Night caller:** Annual settlement tools; finance Night sweeps.
- **Persisted state and invariants:** `assertDiversifiedState`; structure/NAV buckets.
- **Observation / alert:** `get_power_status` with site/contract readouts.
- **Ledger / NAV / settlement:** Weather-derived revenue state-based; decommission liability recorded.

Exact source symbols: src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy / #settleEnergyContracts; src/farmbench/engine/power-system.ts#settlePowerExport / #powerExportQuoteCents; src/farmbench/engine/agronomy.ts#createAgronomySystem.

## Positive path

Convert an eligible field and settle the annual power contract once; assert capital, revenue and decommission liability in NAV.

## Negative / guard path

Convert a field already in crop development; assert specific rejection with unchanged state.

## Findings raised in this stage

None. See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
