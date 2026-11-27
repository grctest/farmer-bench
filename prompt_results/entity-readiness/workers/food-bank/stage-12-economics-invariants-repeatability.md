# Stage 12 — Economics, invariants and repeatability

No fixed-seed dispatcher probe was authorized, so no runtime 365-day reconciliation is claimed. Source arithmetic shows a standing-based NAV credit and a bounded replay surface; entity profitability is not verifiable.

Baseline: seed 1 / standard / opening `standard` / 365 days, source-only, runtime not re-probed. The committed reference (`docs/reference/scripted-year-baseline.json`) covers the scripted crop driver only and is **committed-artifact**, not evidence for this outlet.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| `postLedgerEntry` sees donation | source-verified | Product donation has no posting (`tools/registry/community.ts:587-619`); cash donation posts `professional_fees` debit (`:640-646`); `postLedgerEntry` `ledger.ts:132-159` | Pass (no cash/receivable) |
| `scoreFarmRun` includes relevant assets/liabilities | source-verified | `scoring.ts:813-832`, `:366-377` (standing), `:452-454` (inventory), `:526`/`:587` (quality added at par), haircuts `:656-678` | Partial — standing bucket credited, tool description denies it |
| `assertStateInvariants` survives tick/year | source-verified | `invariants.ts:89` hub, `:130-131`, `:380-425`; `assertCommunity`/`assertReputation` (`invariants-community.ts:8-92`); `runTick` rechecks (`tick.ts`) | Pass |
| Second donation cycle durable | source-verified | Standing/reputation persisted with interaction timestamps (`community.ts:300-323`, `reputation.ts:119-151`); no donation record to compare | Partial (FB-04) |
| Guard paths fail safely | source-verified | Early returns preserve state; idempotency content hash (`dispatcher.ts:774-793`); batch rollback (`session-snapshot.ts:28/87/135`) | Partial |
| Fixed-seed 365-day run reaches terminal state | — | No authorized dispatcher probe; no `bun test` run | **Not verifiable** |
| Entity profitability | committed-artifact + source | Reference baseline covers scripted crop driver only; no donation lens in `COUNTERFACTUAL_LENSES`; seed 1 documented unprofitable in `README.md:3` | **Not verifiable** |

## Full operational trace

- **Public tool / action + exact schema.** `donate` (`tools/registry/community.ts:547-667`), `get_community`, `get_reputation`, `get_food_safety_status`.
- **Registration / availability predicate.** `communityToolEntries` (`:95`), `registry.ts:182`, `:432-441`, `:498-517`, `:520-522`.
- **Handler.** Product/cash branches as above; no ledger/NAV computation in-handler.
- **Engine mutation.** Inventory, neighbour standing, neighbour reputation.
- **Scheduler / Night caller.** Night standing decay via `finance-system.ts:112`; no donation settlement pass.
- **Persisted state + invariants.** As listed; snapshots validated on read (`persistence/snapshot-storage.ts`).
- **Observation / alert.** Standing via `get_community`/`get_reputation`; no donation ledger line.
- **Ledger / NAV settlement.** `+8` standing × 400 cents/point (`scoring.ts:230`, `:366-377`) = +3,200 cents book NAV in both bases (`:526`, `:587`), unhaircut. Inventory `valueCents` removed from the `inventory` bucket (`:452-454`, haircut 0.85 at `:657`). Net economic sign depends on the donated lot's carried value; with a low-value/untraceable lot the trade is NAV-accretive.
- **Exact source symbols / evidence class.** Source rows **source-verified**; baseline row **committed-artifact**; no **runtime-probed** rows.

## Seven gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Partial | FB-02 |
| Reachable | Pass | No hidden state |
| Executed | Pass | Handlers mutate real state |
| Effective | Partial | Standing and inventory real; safety/capacity absent |
| Observable + recoverable | Partial | No donation record/receipt |
| Settled + durable | Pass for state, Partial for NAV disclosure | Standing/NAV persist; misleading "no NAV credit" |
| Repeatable + economical | Not verifiable / Partial | No authorized probe; replay vulnerability (FB-04) |

Findings: **FB-03 (High)**, **FB-04 (Medium)**, **FB-05 (Medium)**.
