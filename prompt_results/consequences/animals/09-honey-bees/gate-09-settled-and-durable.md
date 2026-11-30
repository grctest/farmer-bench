# Gate 9 — Settled and durable

Pollination fees, honey sales, feed, treatment, disposal, liabilities, and NAV post once and survive snapshots, replay, and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Establish capital, feed, treatment, contract, harvest, resale, and disposal actions | `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBeesCore` |
| Registration/availability predicate | Duplicate completions and replay guarded by persisted ids and high-water marks | `src/farmbench/engine/apiary-gates.ts#allocateColonyId` |
| Handler | Disposal writes one distressed posting; resale writes one sale posting; ids retired | `src/farmbench/engine/bees.ts#disposeColony`; `src/farmbench/engine/bees.ts#sellHiveColony` |
| Engine mutation | Contract settlement recomputes from persisted kind and fee factor via invariant | `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts` |
| Scheduler/Night caller | Night winter and storage settlement posts into the same ledger | `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage` |
| Persisted state | Colonies, lots, contracts, standing, and ledger persist across ticks and years | `src/farmbench/engine/bees.ts#ColonyState` |
| Observation/alert | NAV breakdown reconciles honey grade cents and apiary value | `src/farmbench/engine/scoring.ts#computeNav` |
| Recovery action | Duplicate feed, treat, harvest, and contract completions cannot double-post | `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBeesCore` |
| Buyer/disposal gate | Lost colony ids never reused; replaced colonies inherit no phantom premium | `src/farmbench/engine/apiary-gates.ts#withColonyHighWater` |
| Ledger/NAV settlement | `postLedgerEntry`, `assertLedgerBalanced`, `computeNav`, `forcedLiquidationNav`, `scoreFarmRun` | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun` |

Verdict: Pass
Evidence class: source-verified
