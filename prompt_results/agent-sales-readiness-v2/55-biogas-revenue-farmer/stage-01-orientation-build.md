# Stage 1-2: Orientation and build gate

## Evidence matrix

| Gate | Public surface | Registration / availability | Handler | Engine mutation | Night caller | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Orientation | `get_enterprise_status` | order 136, phase `*` | read | none | none | reads digester/energy state | `digesterStatus`: herd, required head, head shortfall, gate met, flat flag, annual revenue, condition, settlement due day, last settled, digestate lots | none | `tools/registry/diversification.ts:506-544` | source-verified |
| Build gate | `build_digester` | order 133, phase `M/A/E` | `buildDigester` | adds structure + digester record | none | `extendedSystems.diversified.digesters`, `structures` | `SCALE_NOT_MET` with required/current head, `PRECONDITION_FAILED` power reason, `ALREADY_BUILT`, `INSUFFICIENT_FUNDS` | posts `equipment`/`cash` and `losses`/`accounts_payable` | `engine/diversified-enterprises.ts:969-1091`; `tools/registry/diversification.ts:323-347` | source-verified |

## Trace

- Orientation is exposed and reachable, and it publishes the herd gate, shortfall and enabling tool (`buy_livestock` before build, `settle_biogas_revenue` after) plus digestate lots (`tools/registry/diversification.ts:506-544`).
- The build gate is real in the handler: herd below `DIGESTER_MIN_HEAD` (100) returns `SCALE_NOT_MET` with `requiredHead`/`currentHead`; `!powerAvailable(state)` returns `PRECONDITION_FAILED` with `power_unavailable` and enabling tools `buy_automation`/`refuel_generator`; a second build returns `ALREADY_BUILT` (`engine/diversified-enterprises.ts:973-1012`).
- Caveat: with no power seam, `powerAvailable` returns true (`engine/power-system.ts:216-218`), so the power gate is vacuous in a default farm. It only blocks when the power seam exists and the grid is down without a usable generator.
- Build posts a real capital cost and a 10% decommission liability to `accounts_payable`, and adds a structure valued at `capital * DIVERSIFIED_RESALE_SHARE` (`engine/diversified-enterprises.ts:1001-1075`).
