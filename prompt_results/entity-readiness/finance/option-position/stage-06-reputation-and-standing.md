# Stage 6 — Reputation and standing — option position

Verdict: **Functional**. The handler derives `standingScore` from persisted processor reputation, and the stored premium now reflects that same factor — OP-02 is resolved in current source. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Standing read from persisted reputation | source-verified | `advanced-systems.ts:726` (`getReputationScore(state, COUNTERPARTY.processor)`) | present |
| Stored premium includes standing factor | source-verified | `options.ts:213-220` + `standingPriceFactor` | **OP-02 NOW-FIXED** |
| Ledger premium equals stored per-unit x quantity | source-verified | `advanced-systems.ts:758` | present |
| `recordDefaultReputation` remembered | source-verified | `reputation.ts` | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `open_option`, `get_options` |
| Exact schema | no caller standing/rate field admitted |
| Registration / availability | options domain |
| Handler | passes engine-derived standing into `openOptionPosition` |
| Engine mutation | premium priced with `standingPriceFactor` |
| Scheduler/Night caller | n/a |
| Persisted state / invariants | premium basis consistent with ledger |
| Observation / alert | status exposes premium |
| Ledger / NAV settlement | one consistent premium posting at any standing |
| Exact source symbols | `standingPriceFactor`, `optionPremiumCentsPerUnit`, `getReputationScore` |
| Evidence class | source-verified |

## Findings raised here
**OP-02 resolved**: prior finding (stored premium omitted standing factor paid at open) no longer reproduces.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. OP-01 caller expiry/floor accepted; OP-03 fractional quantity harness error; OP-04 dead floor; OP-05 economics. Post-remediation context: OP-02 — stored premium includes the standing factor via `market-system.ts#futuresMaintenanceFloorCents` and agrees with the ledger. Current authoritative symbols: `src/farmbench/engine/market-system.ts#futuresMaintenanceFloorCents`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
