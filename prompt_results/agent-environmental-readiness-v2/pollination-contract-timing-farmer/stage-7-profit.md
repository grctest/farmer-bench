# Stage 7 - Profit

**Agent goal:** timing contracts to bloom is rewarded and misaligned rentals punished.

## Evidence matrix

| Field | Evidence |
|---|---|
| Tool / schema | offers / accept / settlement / honey harvest |
| Registration / availability | `apiary.ts:20`, `registry-livestock-bees.ts:272` |
| Handler | settlement `src/farmbench/engine/bees.ts:1564` |
| Engine mutation | cash from contracts; honey inventory from harvest |
| Scheduler / Night caller | apiary TickSystem |
| Persisted state / invariants | contract settlement + inventory |
| Observation / alert | basis, notes, standing |
| Ledger / NAV | contract revenue/cost; honey sale |
| Source symbol | `src/farmbench/engine/calibrated-livestock.ts:385` (fee band) |
| Evidence class | source-verified wiring; **runtime not re-probed** |

## Trace

The payoff is monotone in alignment by construction: a clean delivery pays
`feePerHive * fulfilled * feeFactor` (fee band 6,500-9,000c/hive) while a booking pays 25%. The
deposit is posted as a cash inflow at acceptance (F38-2: the cash gate implies a payment, the
ledger direction implies a receipt), and cancelling leaves it posted (NEW-01), which can distort
the economic signal far more than a timing miss. The agent can also lose beekeeper standing on
bloom sprays without coordination (`src/farmbench/engine/apiary-quality.ts:1009`). No fixed-seed
run was executed, so the realised 365-day profit is not measured. The free-relocation acceptance
(F38-1) and the deposit-direction inconsistency (F38-2) can distort the economic signal.

## Stage gates

- Exposed: yes.
- Reachable: yes.
- Executed: settlement yes; profitability **not runtime-probed**.
- Effective: payoff shape verified in source; magnitude unmeasured.
- Observable/recoverable: yes.
- Settled/durable: yes.
- Repeatable/economical: designed, not measured.

**Verdict: partially functional / not fully verifiable** without a runtime probe.
