# Stage 11 — Standing and reputation

## Stage verdict

**Partially functional.** The purchase is explicitly standing-neutral — no code path moves buyer or counterparty reputation — and the analyst is not a `COUNTERPARTY` kind. Real buyer standing is persisted, banded, and feeds real channel prices, but the analyst provides no reputation guidance and no claimed standing effect has a live caller.

## Persona question

Does buying advice move buyer/counterparty standing through `COUNTERPARTY`/`counterpartyKind`? Is buyer-reputation guidance read from real standing bands, and does any claimed effect have a live caller?

## Evidence matrix

| Trace element | Evidence (exact symbol, file:line) | Evidence class |
|---|---|---|
| Public tool / action + schema | `get_advice source=market_analyst`; no `counterpartyId`/`buyerId` in handler `info-advice.ts:54-56` | source-verified |
| Registration / availability predicate | phase `*`, no prerequisite `info-advice.ts:51` | source-verified |
| Handler | no `adjustReputation` / `recordSaleReputation` call in `info-advice.ts:54-273` | source-verified |
| Engine mutation | ledger/cash/hours/visits only `:205-252` | source-verified |
| Scheduler / Night caller | no standing pass for advice (`tick.ts:26-43`) | source-verified |
| Persisted state + invariants | `COUNTERPARTY` `reputation.ts:18-28`; `counterpartyKind` union `advanced-systems-state.ts:70`; `reputationBand` `:43-58`; invariants-community `invariants.md` mapping | source-verified |
| Observation / alert | `reputationReport` `reputation.ts:226-255`; `get_standing` `observe.ts:1127-1146`; `buyerTerms` `observe.ts:1277-1279` | source-verified |
| Ledger / NAV settlement | reputation not valued into NAV (`reputation.ts:1-8`); price effects `market-sale-paths.ts:129`, `markets.ts:615` | source-verified |
| Exact source symbols | `COUNTERPARTY`, `reputationBand`, `reputationPriceMultiplier`, `counterpartyReputationMultipliers`, `createNegotiationSession`, `adjustReputation` | source-verified |

## Full trace

**Public tool / action / registration.** Unchanged. No buyer or counterparty argument exists on `get_advice`, so there is no handle by which a purchase could target a standing record.

**Handler and engine mutation.** A repo-wide search of `info-advice.ts` finds no call to `adjustReputation`, `recordSaleReputation`, `recordDefaultReputation`, or `counterpartyReputationMultipliers`. The only mutations are ledger/cash/hours/visits (`info-advice.ts:205-252`). **The purchase is standing-neutral — this is the explicit flag the audit asks for.** There is no hidden reputation side effect and no phantom bonus.

**Standing model.** `COUNTERPARTY` enumerates `elevator, processor, landlord, vet, contractor, workers, regulator, coop, inputSupplier` (`reputation.ts:18-28`); there is no analyst/advisor key. `counterpartyKind` in negotiation sessions is limited to `supplier|buyer|landlord|labour` (`advanced-systems-state.ts:70`; set from `profile.counterparty_kind` at `negotiation.ts:224`), so the information provider is not a modelled counterparty kind. Reputation is a bounded 0–100 score (`reputation.ts:35-40`), banded by `reputationBand` (`:43-58`), and converted to price/terms multipliers by `counterpartyReputationMultipliers` (`:103-113`). Those multipliers have live consumers in `buyer-standing.ts:46,70-71`, `market-sale-paths.ts:129` and `markets.ts:615`, so real standing changes real channel prices — but none of that is driven by buying advice.

**Scheduler/Night, invariants.** No advice standing pass exists. `invariants-community.ts` validates reputation state (per `lat.md/invariants#Invariants#Livestock and community`), and since `get_advice` writes no reputation field, it cannot breach that invariant.

**Observation.** `reputationReport` (`reputation.ts:226-255`) is exposed through `get_standing` (`observe.ts:1127-1146`) and the `buyerTerms` observation slice (`observe.ts:1277-1279`), so standing is genuinely observable to the agent — just not as part of the analyst's paid report. The `sales.marketing.adviceSignal` slice (`observe-views.ts:930-951`) carries no reputation band.

**Ledger/NAV.** Reputation is explicitly "never valued into NAV; it only changes prices, terms and access" (`reputation.ts:1-8`). The 50,000¢ fee reduces cash/NAV (stage 10) but buys no standing delta, so any economic value must come solely from the (currently unconsumed) information.

## Positive and negative regression scenarios

- **Positive:** Snapshot `reputationReport(state)` before and after a paid analyst read; assert every score, band, defaults and violations are unchanged (standing-neutral, as documented). Then perform a real sale and assert elevator standing moves via `recordSaleReputation` (`reputation.ts:154-161`).
- **Negative (guard):** Assert no `adjustReputation` caller is reachable from `get_advice`; assert `counterpartyKind` union has no `analyst`/`advisor` member. If a fix adds buyer-reputation guidance, it must read `reputationReport` bands and must not invent a band or mutate standing on a read.

## Stage findings

MA-05 (Medium — standing-neutral with no guidance and no live caller for any claimed effect). See [findings-and-fixes.md](findings-and-fixes.md).
