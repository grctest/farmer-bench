# Stage 2 — Best and worst conditions and donation assignment

The donation handler reads the neighbour record and inventory presence but never reads lot quality, residue/traceability state, or standing band before accepting. Best and worst produce are treated identically.

Baseline: seed 1 / standard / opening `standard` / 365 days, source-only, runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| Handler resolves neighbour before mutation | source-verified | `src/farmbench/tools/registry/community.ts:555-564` (`stringArgAny` neighbours, `findNeighbour`, `UNKNOWN_NEIGHBOUR`) | Pass |
| Handler reads lot quality / soundness | source-verified | `src/farmbench/tools/registry/community.ts:565-586` — only `productId`, `quantity`, `findIndex(lot.productId===productId && lot.quantity>=quantity)`; no `lot.grade`, `residueTestResult`, `origin`, `lotHoldUntilTick` read | **Fail** |
| Unsafe / traceability-lost lot rejected | source-verified | `src/farmbench/engine/food-safety.ts:297-320` (`traceabilityComplete`), `:42` (`residueTestRequired`), `:119` (`residueTestOutcome`), `:378` (`lotHoldActive`); none called from `tools/registry/community.ts:547-667` | **Fail** |
| Sale-path gate reused for donation | source-verified | `src/farmbench/engine/community.ts:214-260` (`neighbourSaleBlock`) called only at `tools/registry/community.ts:419-426` (trade sell), never in `donate` | **Fail** |
| Standing band read before acceptance | source-verified | `src/farmbench/engine/community.ts:88-95` (`communityStandingBand`) published by `communityReport:263-297`; not consulted by `donate` | Partial (observable, not gating) |
| Food-safety state is observable to the agent beforehand | source-verified | `src/farmbench/tools/registry/w3-read-tools.ts:358-429` (`get_food_safety_status`, phase `*`); `src/farmbench/tools/registry/quotes.ts:480-500` (`get_lot_provenance`); `src/farmbench/tools/registry/markets-specialty.ts:579` (`sample_lot`) | Pass |
| Cash-sale disguised as donation is blocked | source-verified | `donate` cash branch posts `professional_fees` debit via `applyCashLedger` (`community.ts:67-91`, `:621-664`); no `other_income` / settlement ticket | Pass |

## Full operational trace

- **Public tool / action + exact schema.** `donate` (`domain:'community'`, `action:'donate'`, `phase:'M/A/E'`), description "Donate cash or product ... no NAV credit" (`tools/registry/community.ts:547-552`). Product branch args: `product`, `quantity|qty`; cash branch: `amountCents|amount_cents|amount`. Exported schema from `registry.ts:243-256` + `input-schema-fallbacks.ts:574-590`; neighbour arg missing (FB-02).
- **Registration / availability predicate.** `communityToolEntries` (`tools/registry/community.ts:95`), no `available`/`prerequisite`; `availableToolsForState` (`tools/registry.ts:498-517`) admits it in every state with a positive inventory or cash balance; no certification gate.
- **Handler.** `tools/registry/community.ts:553-665`: product branch `:565-620`, cash branch `:621-664`. Direct invocation through `dispatcher.ts:1385-1389` after `validateToolArgs` (`dispatcher.ts:1169`) and `normalizeToolArgKeys` (`:1387`).
- **Engine mutation.** Product: inventory quantity and proportional `valueCents` reduced (`:587-602`); neighbour standing `+8` via `adjustNeighbourStanding` (`engine/community.ts:300-323`); reputation `+8` via `adjustReputation` (`engine/reputation.ts:119-151`) under key `neighbour:<id>` (`community.ts:439-441`). Cash: real `professional_fees` cash debit, standing `min(12, 2+round(amount/25000))`.
- **Scheduler / Night caller.** No scheduling involvement; Night only docks standing via complaints (`finance/lifecycle-night.ts:17-22`). No acceptance decision by the food bank occurs at Night.
- **Persisted state + invariants.** `assertCommunity` (`invariants-community.ts:8-57`) bounds standing and requires unique ids; `assertReputation` (`:60-92`) bounds score. No donation record seam exists; search of `engine/state`, `scoring.ts`, `ledger.ts`, `observe.ts` finds no donation field.
- **Observation / alert.** Pre-donation: `get_food_safety_status`, `get_lot_provenance`, `sample_lot`, `get_community`. Post-donation: only standing/reputation deltas in `get_community` / `get_reputation`; no transfer receipt.
- **Ledger / NAV settlement.** Product donation: no `postLedgerEntry` call → no cash/receivable minted (correct). Standing delta is priced at 400 cents/point into NAV (`scoring.ts:230`, `:366-377`, `:526`, `:587`) — see FB-03.
- **Exact source symbols / evidence class.** All rows **source-verified** from current `src/`; the safety helpers are committed engine authorities but their non-use by `donate` is source-verified.

## Seven gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Partial | Registered/visible, but schema cannot express recipient (FB-02) |
| Reachable | Pass | Any inventory lot or positive cash reaches the handler |
| Executed | Pass | Real handler mutates inventory/standing |
| Effective | **Fail** | No quality/safety predicate is read; unsafe and sound lots are indistinguishable (FB-01) |
| Observable + recoverable | Partial | Safety status is readable but no rejection code/enabling tool for a bad donation |
| Settled + durable | Partial | Standing persists; no transfer record persists |
| Repeatable + economical | Partial | Varying args bypasses dispatcher idempotency (FB-04) |

Findings: **FB-01 (High)**, **FB-03 (High)**, **FB-04 (Medium)**.
