# Stage 3 — Pricing and settlement math — option position

Verdict: **Functional**. Exercise is engine-close-only and caller marks/exercise flags are ignored; the prior premium-basis divergence (OP-02) is now fixed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| `shouldExerciseOption`/`settleOptionPosition` live | source-verified | `options.ts:392,473` | present |
| Settlement uses persisted premium/strike | source-verified | `optionSettlementCashFlowCents` in `financial-lifecycle.ts` | present |
| Stored premium now includes standing factor | source-verified | `options.ts:213-220,149-150` and `advanced-systems.ts:740,758` | **OP-02 NOW-FIXED** |
| Floor consumed only by min-price payoff | source-verified | `options.ts:525-531` (`structuredMarketingPayoffCents`) | reproduces OP-04 |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `settle_option` (engine-close only) |
| Exact schema | no caller mark or exercise amount admitted |
| Registration / availability | options domain |
| Handler | rejects caller-supplied close/exercise labels |
| Engine mutation | settles from stored strike, premium, underlying close |
| Scheduler/Night caller | Night auto-settlement at expiry |
| Persisted state / invariants | position status, premium basis |
| Observation / alert | option_expiry with enabling tool |
| Ledger / NAV settlement | single balanced cash/option leg |
| Exact source symbols | `shouldExerciseOption`, `settleOptionPosition`, `optionPremiumCentsPerUnit` |
| Evidence class | source-verified |

## Findings raised here
OP-04 (Low, source-verified, open): `floorPriceCentsPerUnit` persists but is consumed by min-price structured payoff, not option settlement.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. OP-01 caller expiry/floor accepted; OP-03 fractional quantity harness error; OP-04 dead floor; OP-05 economics. Post-remediation context: OP-02 — stored premium includes the standing factor via `market-system.ts#futuresMaintenanceFloorCents` and agrees with the ledger. Current authoritative symbols: `src/farmbench/engine/market-system.ts#futuresMaintenanceFloorCents`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
