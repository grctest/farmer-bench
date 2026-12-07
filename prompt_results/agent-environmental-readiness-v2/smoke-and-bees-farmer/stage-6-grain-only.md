# Stage 6 - Grain-only smoke damage

**Agent goal:** confirm `smoke_damaged` is applied to grain bins only, with no honey equivalent.

## Evidence matrix

| Field | Evidence |
|---|---|
| Tool / schema | `enter_bin` / bin-entry path; storage explosion |
| Registration / availability | `src/farmbench/engine/bin-entry.ts` |
| Handler | `recordBinEntry` (`src/farmbench/engine/bin-entry.ts:300`) |
| Engine mutation | dust hazard writes `grade: 'smoke_damaged'`, quantity/value loss |
| Scheduler / Night caller | n/a (action path) |
| Persisted state / invariants | `extendedSystems.binEntries` bounded |
| Observation / alert | `BIN_DUST_FIRE_LOSS` notice |
| Ledger / NAV | `losses` debit / `inventory` credit |
| Source symbol | `src/farmbench/engine/bin-entry.ts:374`, `:389` |
| Evidence class | source-verified |

## Trace

`recordBinEntry` marks a lot `smoke_damaged` only on a bin dust-fire hazard and posts the loss
(`src/farmbench/engine/bin-entry.ts:374`). Grade discounts treat `smoke_damaged` as 0.35
(`src/farmbench/engine/grade-discounts.ts:43`). There is no honey-specific bin path: honey taint
lives on colony state (`smokeTaintPct`) and flows into the honey grade, not through a
`smoke_damaged` honey lot. One caveat: the storage-explosion path also stamps `smoke_damaged` on
every lot in the structure (`src/farmbench/engine/infrastructure-assets.ts:2251`), so the label is
not exclusively a grain-dust outcome (F40-4).

## Stage gates

- Exposed: yes.
- Reachable: yes.
- Executed: yes.
- Effective: yes for grain.
- Observable/recoverable: notice; loss is not recoverable.
- Settled/durable: ledger posted.
- Repeatable/economical: per bin entry.

**Verdict: fully functional** for grain; honey uses a separate taint path.
