# Stage 5 - Settlement

**Agent goal:** aligned flowering pays the full fee.

## Evidence matrix

| Field | Evidence |
|---|---|
| Tool / schema | no tool; Night settlement |
| Registration / availability | in `createApiarySystem` (`src/farmbench/engine/bees.ts:1564`) |
| Handler | `apiaryContracts = contractsWithOverlap.map(...)` settlement branch (`:1565`) |
| Engine mutation | contract `status='settled'`, fee factor, settlement cents, note |
| Scheduler / Night caller | apiary TickSystem at `day >= endDay`, same year, night |
| Persisted state / invariants | settled fields; livestock invariant re-derives `settlementCents` (`src/farmbench/engine/state/invariants-livestock.ts`) |
| Observation / alert | `deliveryBasis`, `settlementNote`, `feeFactor`, `pollinationDelivered` |
| Ledger / NAV | `cash` debit / `custom_work` credit for revenue (`:1739`) |
| Source symbol | `src/farmbench/engine/bees.ts:1573` (delivered filter), `:1644` (fee factor) |
| Evidence class | source-verified |

## Trace

At the window-end night the settlement filters delivered colonies: a colony must map to a field,
have a non-failed stand with positive pollination sensitivity, be flowering now (and
`bloomOverlapDays > 0` for the contract), and be a live colony with positive health
(`src/farmbench/engine/bees.ts:1573`). The fee factor is
`(1 - fallout) * forageScale * coverage * settlementRiskFactor` (`:1644`), where coverage is
`min(1, fulfilled / requiredHives)`. Full fee requires all colonies delivered, full coverage, good
forage, no bloom-spray fallout and a `crop in bloom` risk label (factor 1). Revenue is posted only
when `fulfilledColonies > 0` (`:1649`).

## Stage gates

- Exposed: n/a (automatic).
- Reachable: yes.
- Executed: yes.
- Effective: yes - pays or falls to booking.
- Observable/recoverable: basis and notes returned.
- Settled/durable: settled once; invariant checks the amount.
- Repeatable/economical: one settlement per contract.

**Verdict: fully functional.**
