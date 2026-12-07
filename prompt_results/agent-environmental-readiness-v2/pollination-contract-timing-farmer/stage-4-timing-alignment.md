# Stage 4 - Timing alignment

**Agent goal:** the agent can tell whether the rental window overlaps actual crop flowering.

## Evidence matrix

| Field | Evidence |
|---|---|
| Tool / schema | `manage_bees action=offers` / `inspect_contracts`; `get_field_status` |
| Registration / availability | `apiary.ts:20`; observability |
| Handler | risk label in `pollinationOffers` (`registry-apiary-contracts.ts:134`); `bloomOverlapDays` in `createApiarySystem` |
| Engine mutation | `bloomOverlapDays` incremented per in-window flowering day (`src/farmbench/engine/bees.ts:1457`) |
| Scheduler / Night caller | apiary TickSystem each tick |
| Persisted state / invariants | `bloomOverlapDays` on the contract |
| Observation / alert | offer `settlementRisk`; field `stage`, `predictedFloweringDay` |
| Ledger / NAV | none |
| Source symbol | `src/farmbench/engine/bees.ts:1466` (overlap), `src/farmbench/engine/phenology.ts:465` (`stageForGdd`) |
| Evidence class | source-verified |

## Trace

While an accepted contract is inside its window, each tick checks whether any contracted colony's
seam field is flowering (live stage or `stageForGdd`) and increments `bloomOverlapDays`
(`src/farmbench/engine/bees.ts:1466`). The flowering set is built from `cropStand.stage` or
`stageForGdd` (`src/farmbench/engine/bees.ts:1014`). `stageForGdd` is the same phenology authority
used by the offer projection and field status (`src/farmbench/engine/phenology.ts:465`).

So alignment is observable and recorded. The residual risk is that the *offer* window was a
constant-GDD projection while the *overlap* is measured against realised flowering - the agent
must monitor `bloomOverlapDays` rather than trust the advertised window.

## Stage gates

- Exposed: yes.
- Reachable: yes.
- Executed: yes.
- Effective: yes - overlap gates settlement.
- Observable/recoverable: yes (overlap and stage visible).
- Settled/durable: persisted on the contract.
- Repeatable/economical: per tick.

**Verdict: fully functional.**
