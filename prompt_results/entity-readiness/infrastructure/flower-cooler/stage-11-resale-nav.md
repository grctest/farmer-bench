# Stage 11 — Resale and NAV

Verdict: **Not functional** for the cooler. NAV and structure valuation machinery is live, but there is no cooler asset to count, price, write down or dispose of.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail (entity) | Generic sale tools; no cooler target |
| Reachable | Fail | No owned cooler |
| Executed | Fail | No sale call |
| Effective | Fail | No condition-driven proceeds |
| Observable and recoverable | Fail | No cooler valuation readout |
| Settled and durable | Fail | No cash/inventory post |
| Repeatable and economical | Fail | No keep-vs-sell choice |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| NAV is live | `src/farmbench/engine/scoring.ts#computeNav:757`, `#computeDetailedNav:1484` | Structure and infrastructure buckets; no cooler row | source-verified |
| Infrastructure NAV helper is live | `src/farmbench/engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents:34` | Prices registered assets from cost/condition | source-verified |
| Structure basis is live | `src/farmbench/engine/scoring.ts#structureNavBasisCents` | Full-resale basis and single condition write-down | source-verified |
| Resale helper is live | `src/farmbench/engine/machinery.ts#resaleValueAtCondition:400` | Condition-driven for machinery; no cooler instance | source-verified |
| Ledger is authority | `src/farmbench/engine/ledger.ts#postLedgerEntry:141` | No cooler sale row | source-verified |
| Design intent requires NAV | `lat.md/scoring.md:9`, `lat.md/invariants.md:11` | Dual-basis NAV documented; no cooler | committed-artifact |

## Full trace

1. **Public tool/action + schema.** Generic sale/structure tools; no cooler id.
2. **Registration / availability.** `TOOL_REGISTRY:578`; no cooler predicate.
3. **Handler.** No cooler disposal handler.
4. **Engine mutation.** No sale mutation.
5. **Scheduler / Night caller.** No auction settlement.
6. **Persisted state + invariants.** `assertStateInvariants:102` has no cooler state.
7. **Observation / alert.** No valuation reported.
8. **Ledger / NAV settlement.** `computeNav:757` cannot double-count an absent asset.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc rows **committed-artifact**.

## Findings

FCOOL-10 (Medium). Fix: once the structure exists, ensure `computeDetailedNav:1484` counts it once (as structure or infrastructure asset, not both), price resale from persisted condition through `infrastructureAssetNavValueCents:34`, and verify `assertStateInvariants:102` across disposal. See `findings-and-fixes.md`.
