# Stage 02 — Work enabled and compatibility

## Stage question

Does the 150 hp tractor carry `transport_machine`, power 150 hp implements, refuse a 200 hp implement, charge 0.5 h attach / 1 h header at catalog speed, and drive a persisted outcome?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | `configure_machine` registered once |
| Reachable | Pass | source-verified | Tractor and implement must be owned/delivered |
| Executed | Pass | source-verified | `checkMachineConfigure` runs; switch time charged |
| Effective | Partial | source-verified | 200 hp refused; 75 hp silently accepted |
| Observable & recoverable | Pass | source-verified | `IMPLEMENT_INCOMPATIBLE` with reason |
| Settled & durable | Pass | source-verified | Attachment persisted |
| Repeatable & economical | Partial | source-verified | No over-power efficiency signal |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| 150 hp tractor | `src/farmbench/catalog/data/equipment.json:32-56` | source-verified | `power_hp: 150` |
| 150 hp implements | `equipment.json` `planter_16row` (`:114-120`), `chisel_plow_12ft` (`:304-310`), `field_cultivator_15ft` (`:331-337`), `subsoiler` (`:358-364`), `potato_planter_4row` (`:843`), `potato_harvester_2row` (`:870`) | source-verified | Confirmed |
| 200 hp implement | `equipment.json` `beet_defoliator_lifter` (`:897`) | source-verified | `required_power_hp: 200` |
| Under-power refusal | `src/farmbench/engine/machinery.ts#checkMachineConfigure` (`:896-910`) | source-verified | 150 < 200 → `IMPLEMENT_INCOMPATIBLE` |
| No over-power refusal | `machinery.ts:896-910` | source-verified | 75 hp implement accepted on 150 |
| Switch hours | `machinery.ts:760-763, 938-944` | source-verified | 0.5 / 1 |
| Catalog speed | `machinery.ts#travelSpeedKphFor` (`:790-801`) | source-verified | 30 kph for this tractor |
| Switch charged to order | `src/farmbench/tools/registry/machinery-configure.ts:590-653` | source-verified | Distance, `switchHoursPending`, worker pay |
| Persisted pairing | `machinery-configure.ts:514-560` | source-verified | `attachmentId`, `configure` |

## Full trace

- Tool: `configure_machine` (`machinery-configure.ts:34-731`).
- Handler: catalog/fleet resolution → header scope → `checkMachineConfigure` → options/weight/settings → stamp → switch charge.
- Engine: machine attachment/config; order distance/hours; labour.
- Scheduler: activation re-checks delivery/grounding/service/cold (`machine-capability.ts:234-299`).
- Observation: status `attachmentId`, `configure`, `installedOptions`.
- Ledger / NAV: factory options post once and raise basis.
- Invariants: config fields persisted.

## Source-verified specifics and gaps

- The 200 hp beet lifter is correctly refused on the 150 hp tractor; this is the one place where the power gate is genuinely a ceiling.
- **RC150-07 (Low):** a 75 hp implement is accepted on the 150 with no warning; the prompt's "under-powered or over-tier implements are refused" is only half implemented (minimum power).
- The 30 kph rating governs switch travel only (open F-EQ-03).
