# Stage 02 — Work enabled and compatibility (power, mount, crop scope, headers/options)

## Stage question

Does the 75-hp tractor carry `transport_machine`, power every T1 75-hp implement, enforce a power ceiling, charge 0.5 h attach / 1 h header switches at catalog speed, and drive a persisted crop or haul outcome rather than a notice?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | `configure_machine` and work-order tools registered once |
| Reachable | Pass | source-verified | Requires the tractor and implement in the fleet; no hidden state |
| Executed | Pass | source-verified | `checkMachineConfigure` runs in the handler; switch time is charged to a bound order |
| Effective | Partial | source-verified | Under-power is refused, but over-power/over-tier pairing is accepted with no warning |
| Observable & recoverable | Pass | source-verified | `IMPLEMENT_INCOMPATIBLE` with reason; `preWorkQuote` returned |
| Settled & durable | Pass | source-verified | `attachmentId`/`configure.attachmentId` persisted on the machine |
| Repeatable & economical | Partial | source-verified | Switch costs are real; no efficiency penalty for a huge tractor on a small implement |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Tractor exposes `transport_machine` | `src/farmbench/catalog/data/equipment.json:23` | source-verified | Confirmed |
| T1 implement at 75 hp exists | `equipment.json` `planter_8row` (`required_power_hp: 75`) | source-verified | Confirmed |
| Minimum-power refusal | `src/farmbench/engine/machinery.ts#checkMachineConfigure` (`:896-910`) | source-verified | `powerHp === null || powerHp < requiredPowerHp` → `IMPLEMENT_INCOMPATIBLE` |
| No over-power / over-tier refusal | `machinery.ts:896-910` | source-verified | No branch for `powerHp > requiredPowerHp`; tier is not consulted |
| Attach switch 0.5 h, header 1 h | `machinery.ts:760-763`, `:938-944` | source-verified | Confirmed |
| 8 kph switch travel fallback; catalog speed authority | `machinery.ts:766,782-801` | source-verified | `travelSpeedKphFor` returns catalog 30 kph for this tractor; 8 kph only when absent |
| Switch time charged to bound order | `src/farmbench/tools/registry/machinery-configure.ts:590-653` | source-verified | `switchHoursPending` and distance added, worker pay accrued |
| Attachment persisted | `machinery-configure.ts:514-560` | source-verified | `attachmentId` + `configure.attachmentId` stamped |
| Header mount guard | `machinery.ts:923-937` | source-verified | Combine header cannot bind to a tractor |
| Capability-vs-operation guard | `machinery.ts:911-922`; `machinery-configure.ts:225-262` | source-verified | Implement capabilities must include the operation |

## Full trace

- Public tool: `configure_machine` (`src/farmbench/tools/registry/machinery-configure.ts:34-731`).
- Schema / registration: `domain: 'machinery'`, `phase: 'M/A/E'`, aliases accepted for `attachmentId`/`headerId`/`cropId`.
- Handler: resolves fleet and catalog records, validates header kind/crop scope, calls `checkMachineConfigure`, validates factory options/weight/ballast/tyre/combine settings, stamps the pairing, charges switch distance and hours to a live order.
- Engine mutation: machine `attachmentId`, `configure`, `headerId`; order `totalDistanceKm`, `remainingDistanceKm`, `switchHoursPending`; labour pay.
- Scheduler / Night: activation later re-checks delivery, grounding, service and cold start (`src/farmbench/engine/scheduler/machine-capability.ts:234-299`).
- Observation: `get_machinery_status` returns `attachmentId`, `headerId`, `configure`, `installedOptions`.
- Ledger / NAV: factory options post once to equipment/cash and raise the full-condition basis.
- Invariants: configured fields are persisted state and survive the tick.

## Source-verified specifics and gaps

- The tractor's 75 hp is the binding ceiling for `planter_8row` (75 hp) and lower-power implements; a 150-hp implement is refused on this tractor.
- **UT-04:** a 300-hp tractor may pull a 75-hp implement with no warning or efficiency consequence; the prompt's "over-tier refused" claim is only a minimum-power gate. This is a Low finding (no economic exploit, but the advertised warning is absent).
- The tractor's catalog 30 kph governs only the field-edge switch trip (`travelSpeedKphFor`); field work speed remains implement/work-order governed (open F-EQ-03, Low).
