# Stage 6 — Payroll analogue: no cash, only standing

The product-donation path posts no ledger entry and never invokes `buildSettlementTicket`, so it mints neither cash nor a receivable. The cash-donation branch is a genuine cash outflow. The advertised "no NAV credit" is false because standing is priced into NAV.

Baseline: seed 1 / standard / opening `standard` / 365 days, source-only, runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| Product donation posts no cash/receivable | source-verified | `tools/registry/community.ts:587-619` — inventory + standing + reputation only; no `postLedgerEntry`/`applyCashLedger` call | Pass |
| Cash donation is a real outflow | source-verified | `tools/registry/community.ts:640-646` → `applyCashLedger` (`:67-91`) → `postLedgerEntry` (`engine/ledger.ts:132-159`), account `professional_fees` (`ledger.ts:112`) | Pass |
| `buildSettlementTicket` never invoked by donation | source-verified | `engine/elevator.ts:755` (definition), sole callers `:271`, `:1036`, `tools/registry/logistics.ts:561`; no import in `tools/registry/community.ts` | Pass |
| Inventory debit matched by genuine transfer, not sale | source-verified | `community.ts:587-602` removes quantity/`valueCents` with no `other_income` posting; trade sell uses `applyCashLedger` at `:458-464` | Pass |
| `assertStateInvariants` treats donated lot as removed with no revenue | source-verified | `invariants.ts:89` hub, `:130-131` community checks, `:380-425` inventory checks; ledger cash vs `finance.cashCents` cross-check in hub | Pass |
| `scoreFarmRun` gives no NAV credit for donation | source-verified | `scoring.ts:813` (`scoreFarmRun`), `:311` (`environmentalQualityBreakdown`), `:366-377` (standing loop), `:526`/`:587` (added at par to both bases), `STANDING_CENTS_PER_POINT=400` at `:230` | **Fail** — +8 standing = +3,200 cents NAV book credit |
| No path lets donation become cash or second sale | source-verified | `donate` ignores `action`; trade action restricted at `community.ts:412-418`; no receivable write in donate | Pass |

## Full operational trace

- **Public tool / action + exact schema.** `donate` (`phase M/A/E`) product vs cash branches (`tools/registry/community.ts:547-665`).
- **Registration / availability predicate.** Single community entry (`community.ts:95` → `registry.ts:182`, `:432-441`); no cash precondition beyond `finance.cashCents >= amountCents` (`:633-639`).
- **Handler.** Product branch `:565-620`; cash branch `:621-664`.
- **Engine mutation.** Inventory quantity/value reduction; neighbour standing; neighbour reputation. Cash branch additionally debits cash and credits `professional_fees`.
- **Scheduler / Night caller.** None; no settlement work order. Night only applies complaint-based standing changes (`finance/lifecycle-night.ts:17-22`).
- **Persisted state + invariants.** Ledger balanced by `postLedgerEntry` (`ledger.ts:143-159`); hub asserts ledger cash equals `finance.cashCents`; `assertCommunity`/`assertReputation` bound standing/score.
- **Observation / alert.** `get_community`, `get_reputation`; tool description at `community.ts:143-144` claims relationships "do not affect NAV", contradicted by scoring.
- **Ledger / NAV settlement.** No posting for product donation (correct cash boundary); standing NAV bucket credited unhaircut in both holding and forced-liquidation bases (`scoring.ts:526`, `:587`; haircut table `:656-678` has no standing/quality bucket).
- **Exact source symbols / evidence class.** All **source-verified**.

## Seven gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Partial | Tool exposed; schema omits recipient (FB-02) |
| Reachable | Pass | Product and cash paths have clear preconditions |
| Executed | Pass | Real mutation |
| Effective | Partial | Cash boundary holds; NAV disclosure wrong (FB-03) |
| Observable + recoverable | Partial | No donation receipt; misleading description |
| Settled + durable | Pass | No cash mint; balances reconcile |
| Repeatable + economical | Partial | Standing/NAV replay (FB-04) |

Findings: **FB-03 (High)**, **FB-04 (Medium)**.
