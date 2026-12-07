# Stage 1-2: Orientation and power availability

## Evidence matrix

| Gate | Public surface | Registration / availability | Handler | Engine mutation | Night caller | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Orientation | `get_power_status` (phase `*`) | `operations.ts:825` | reads power state | none | none | `extendedSystems.power` | grid up, generator, fuel, switch condition, low-reserve alert, export quote, grid share, settlement day, outage hazard | none | `tools/registry/operations.ts:825-892` | source-verified |
| Availability | `powerAvailable` | engine helper | n/a | n/a | consumed by automation, security, herd work, scoring | n/a | `available` in status | NAV availability bucket (opt-in) | `engine/power-system.ts:215-224` | source-verified |

## Trace

- Orientation is exposed and reachable. `get_power_status` is a `*`-phase read tool that returns the persisted power record, `available`, generator capacity/fuel, installed transfer-switch condition, the low-reserve alert, `exportQuote` (exportable kWh, tariff, credit), `gridExportShare`, `settlementDueDay`, `lastExportDay`, the seeded outage hazard and the standalone-surplus advisory (`tools/registry/operations.ts:849-889`).
- `powerAvailable` is not notice-only: it is consumed by automation (`engine/automation.ts:205, 519, 580, 649, 704, 758`), farm security (`engine/farm-security.ts:207, 456, 490, 546`), herd work (`engine/herd-work.ts:566, 592`), the digester build gate (`engine/diversified-enterprises.ts:986`), the export settlement gate (`engine/power-system.ts:624`) and scoring (`engine/scoring.ts:943`).
- With **no power seam** (default), `powerAvailable` returns `true` (`engine/power-system.ts:216-218`), so the gate is vacuous by default and export settlement is allowed. The availability bucket on NAV is opt-in (`applyPowerAvailabilityBucket`, `:198-211`).
