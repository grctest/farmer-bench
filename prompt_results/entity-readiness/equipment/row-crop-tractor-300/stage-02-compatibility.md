# Stage 02 — Work enabled and compatibility

## Stage question

Does the 300 hp tractor carry `transport_machine`, power T3 implements, refuse under-powered pairings, charge switch time, and warn (or refuse) when a T1/T2 implement is wastefully attached?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | `configure_machine` registered |
| Reachable | Pass | source-verified | Tractor and implement owned/delivered |
| Executed | Pass | source-verified | Configure check and switch charge |
| Effective | Partial | source-verified | Minimum power enforced; over-power not warned |
| Observable & recoverable | Pass | source-verified | `IMPLEMENT_INCOMPATIBLE` |
| Settled & durable | Pass | source-verified | Pairing persisted |
| Repeatable & economical | Partial | source-verified | No efficiency signal for mismatch |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| 300 hp tractor | `src/farmbench/catalog/data/equipment.json:59-83` | source-verified | `power_hp: 300` |
| T3 implement 200 hp | `equipment.json` `beet_defoliator_lifter` (`:897`) | source-verified | Accepted (300 ≥ 200) |
| Minimum-power refusal | `src/farmbench/engine/machinery.ts#checkMachineConfigure` (`:896-910`) | source-verified | Confirmed |
| No over-power branch | `machinery.ts:896-910` | source-verified | 75 hp implement accepted silently |
| Switch hours | `machinery.ts:760-763, 938-944` | source-verified | 0.5 / 1 |
| Catalog speed | `machinery.ts#travelSpeedKphFor` (`:790-801`) | source-verified | 30 kph |
| Switch charged | `src/farmbench/tools/registry/machinery-configure.ts:590-653` | source-verified | Confirmed |
| Persisted pairing | `machinery-configure.ts:514-560` | source-verified | Confirmed |

## Full trace

- Tool: `configure_machine`.
- Handler: catalog resolution → header scope → power/capability check → options/settings → stamp → switch charge.
- Engine: machine config; order distance/hours.
- Scheduler: activation checks delivery/grounding/service/cold.
- Observation: status.
- Ledger / NAV: options only.
- Invariants: config persisted.

## Source-verified specifics and gaps

- The 300 hp tractor can pull every catalog tractor implement, so the minimum-power gate never refuses a valid implement; the only failure is a non-existent or header-mismatched attachment.
- **RC300-05:** no warning when a 75 hp implement is attached to a 300 hp unit, contrary to the prompt's "not wastefully accepted without warning".
- No runtime probe.
