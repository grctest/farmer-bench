# Stage 10 — Profit, invariants and repeatability (`skid_loader_bucket`)

**Stage verdict: Not verifiable for economics; technical support partially functional (source-verified).**

## Trace

| Gate | Evidence |
|---|---|
| Cash-flow coverage (source) | Purchase/lease price from catalog (`registry/machinery.ts:923-925,1736-1765`); configure switch time only (no cash); fuel burn 5 L/h from bucket's stamped 70 L tank via `FALLBACK_BURN_L_PER_H` (`machinery-system.ts:100-106`); service fee via `runScheduledMaintenance`; repair via `repairQuoteCents`; resale via `machineSaleQuoteCents` less 3% commission and 15,000¢ transport. |
| Construction value (source) | One completed construct order raises a structure by `CONSTRUCT_CONDITION_GAIN_PCT = 10` (`infrastructure-assets.ts:89,940-1008`); structure resale/condition is priced into NAV by scoring's structure bucket. No per-attachment revenue rate exists. |
| Invariants | `assertStateInvariants` runs on validated ticks and persisted reads (`invariants.ts:1084,1271-1279`); ledger postings must balance (`ledger.ts:141-168`). |
| Persistence across tick/year | Condition, hours, fuel, `laidUp`, `lastConstructWorkOrderId` are persisted machine/structure fields; no year-reset of engine hours exists in source. Second-cycle persistence is therefore source-plausible. |
| Repeatability | No harness fault was observed because **no run was executed**. Source shows no attachment-specific crash path. |
| Economic evidence | Root `README.md:3-5` describes the published scripted-year baseline as reproducibility evidence and explicitly says FarmBench is a partial benchmark, not a playability proof. The baseline covers the scripted crop-and-layer driver, not a skid-loader-bucket strategy. No per-attachment profit number is published. |

## Evidence matrix

| Claim | Evidence class | Result |
|---|---|---|
| Full cost stack is state-derived | source-verified | All prices/rates traced above; no caller price key is consumed. |
| Second year carries hours/condition | source-derived (not probed) | Persisted fields survive ticks; no reset path located. |
| Fixed-seed 365-day profit for this entity | **not verifiable** | No entity-specific lifecycle driver, lens or committed artifact; no dispatcher probe authorized. |
| Guard paths fail safely | source-verified for codes; runtime not re-probed | Stage 9 matrix. |

**Findings:** SLB-03 (Medium — missing economic evidence for the entity). **Regressions:** positive — add a fixed-seed driver that buys a bucket, completes one construct order and resells it, then assert positive entity margin and hours/condition continuity in year 2; negative — a caller-supplied `priceCents`/`conditionGain` must not alter the margin.
