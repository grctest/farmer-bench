# Stage 2 - Work enabled and compatibility

## Stage question

Is `construct` a real reachable action for the wagon, and is there a handler that binds the wagon, an operator with adequate skill and enabling feed inventory; does `checkMachineConfigure` treat a T1 specialist wagon correctly; and is there a second "construct" registration shadowing it?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Partial | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Capability is `construct` | `equipment.json` (`capabilities: ["construct"]`) | source-verified | Confirmed |
| TMR is treated as a yard-only construct machine | `src/farmbench/engine/scheduler/capacity.ts:301-315` (`isYardOnlyMachine`, comment names the TMR wagon) | source-verified | Confirmed |
| Real mixing tool is `mix_tmr` (domain inputs) | `src/farmbench/tools/registry/inputs.ts:606` | source-verified | Confirmed |
| No second construct registration for the wagon | only the generic construct work-order path exists | source-verified | Confirmed |
| Mix requires a delivered, serviceable wagon | `inputs.ts:780-860` (`NO_CAPABLE_EQUIPMENT`) | source-verified | Confirmed |

## Full trace

1. **Public tool** - `mix_tmr`.
2. **Schema** - component lot ids and kg, `machineId`, pad/feed flags.
3. **Handler** - selects the wagon (or a named one) and validates serviceability (`inputs.ts:780-870`).
4. **Engine mutation** - consumes feed lots, creates a `tmr-ration` lot, wears/fuels the wagon.
5. **Scheduler/Night** - none for mixing; it is synchronous.
6. **Observation** - `buildObservation` publishes TMR lots and pad flags.
7. **Ledger/NAV** - fuel and wear postings.
8. **Invariants** - lot quantities non-negative.

## Source-verified specifics and gaps

- `construct` is a generic work-order operation (structures, loaders); it is not the wagon's mixing action. The source comments explicitly classify the TMR wagon as yard-construction for capacity purposes.
- **Gap (Low)**: the catalog capability does not describe the real work. An agent reading the catalog would expect a construct order, but the actual action is `mix_tmr`. This is prompt/catalog drift, not a dead advertised mixing capability.
