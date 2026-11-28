# Stage 9 — Interaction with crops, livestock and storage

**Entity:** `fuel_tank` / `water_system` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | machine work orders, `manage_water_ops`, sale | source-verified |
| Handler | `machinery-system.ts:352`; `livestock-tick.ts:373`; `market-channels.ts` haul cost | source-verified |
| Engine mutation | `machinery.ts:1232` (dry tank stalls work); `livestock-reserves.ts:100` (frozen water refusal) | source-verified |
| Tick carry | `tick.ts:80` runs work-order completion + herd detail | source-verified |
| Ledger / invariant | `ledger.ts:141`; `tick.ts:103` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Dry tank stalls/throttles field work | `machinery.ts:1232`; `machinery-system.ts:352` | source-verified | Effective | PASS |
| Frozen water causes stock refusal/condition loss | `livestock-reserves.ts:100`; `livestock-tick.ts:373` | source-verified | Effective | PASS |
| Same litre not burned and resold | `assertStateInvariants` + ledger | source-verified | Settled | PASS |
| Hauling fuel reaches delivered grain cost | `market-channels.ts` | source-verified | Effective | PASS |
| Outage has specific non-destructive code | handler gates | source-verified | Observable | PASS |

**Gates:** all PASS.

**Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
