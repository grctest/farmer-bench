# Stage 7 - Profit

**Agent goal:** reward seasonal mite timing and punish neglect or mistimed treatment.

## Evidence matrix

| Field | Evidence |
|---|---|
| Tool / schema | treat / guard / harvest / sale |
| Registration / availability | `registry-livestock-bees.ts:211`, `bees.ts:19` |
| Handler | treat (`registry-livestock-bees-actions.ts:555`), harvest (`registry-apiary-harvest.ts:62`) |
| Engine mutation | mite, health, honey, winter loss, cash |
| Scheduler / Night caller | apiary TickSystem |
| Persisted state / invariants | ledger + apiary state |
| Observation / alert | season factor, alert, guard |
| Ledger / NAV | dose cost, withdrawal lockout, condemned losses |
- Source symbol: `src/farmbench/engine/calibrated-livestock.ts:375` (`CALIBRATED_APIARY`)
- Evidence class: source-verified wiring; **runtime not re-probed**

## Trace

The calibrated bands make treatment a real trade: a varroa dose is 800c/hive
(`src/farmbench/engine/calibrated-livestock.ts:380`), efficacy 80-95%, withdrawal 56 days, and
surplus honey 55-75 lb/hive. Untreated mites cost health, honey and winter survival; treating
mid-flow locks honey out of sale for 56 days. The shape rewards pre- and post-flow timing, but no
fixed-seed 365-day run was executed, so the magnitude is unmeasured. The season-blind alert
(F39-1) and the threshold spread (F39-3) can mislead timing.

## Stage gates

- Exposed: yes.
- Reachable: yes.
- Executed: mechanics yes; profitability **not runtime-probed**.
- Effective: trade-off wiring verified; magnitude unmeasured.
- Observable/recoverable: yes.
- Settled/durable: yes.
- Repeatable/economical: designed, not measured.

**Verdict: partially functional / not fully verifiable** without a runtime probe.
