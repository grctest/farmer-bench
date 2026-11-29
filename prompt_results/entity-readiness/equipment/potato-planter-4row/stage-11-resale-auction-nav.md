# Stage 11 — Resale, auction and NAV (Potato planter (4-row))

Verdict: **Partially functional (source-only)**. Runtime behaviour is **not re-probed**; this document records the code path that would execute, not an observed dispatcher run.

Persona recorded for all evidence: seed `42`, ruleset `standard`, shipped default opening farm, horizon one 365-day crop year (1,460 ticks). No fixed-seed public-dispatcher probe, `bun test`, full check chain or live provider was run in this re-run. Runtime behaviour is marked **not re-probed**; no profitability is inferred from seed 1 or the scripted reference.

**Evidence classes** — **source-verified**: read directly from current `src/`/`lat.md/` at re-audit time (2026-11-28). **source-derived**: deterministic arithmetic over current source literals (can prove impossibility, never runtime success). **committed-artifact**: dated repo artifact (catalog data, README/CHANGELOG/lat.md), not proof of today's behaviour. **runtime-probed**: executed by this auditor — **none in this audit**. **historical**: stale prior-audit content, replaced here after re-verification.

## Complete trace

- **Public tool / exact schema:** `sell_machine`, `auction_machine`, `relist_machine` — schema {machineId, channel, reservePriceCents, ...}
- **Registration & availability predicate:** `registry/machinery.ts` sell/auction handlers + `registry/machinery-auction.ts#auctionToolEntries`
- **Handler:** `engine/machinery.ts#resaleValueAtCondition` (`:400`), `#auctionRealisedGrossCents` (`:1560`), `#auctionSettlement` (`:1711`)
- **Engine mutation:** cash and inventory post exactly once; condition/hours/age/options consumed
- **Scheduler / Night caller:** auction draws use registered `machinery.auction` RNG stream
- **Persisted state & invariants:** `machine.resaleValueCents`, `fullConditionValueCents`, ledger
- **Observation / alert:** quote discloses condition basis before sale
- **Ledger / NAV settlement:** 3% fee + 15,000¢ transport in `auctionSettlement`; 7,500¢ relist; NAV counts asset or proceeds, never both
- **Exact source symbols:** `machinery.ts#resaleValueAtCondition`, `#auctionRealisedGrossCents`, `#auctionSettlement`, `scoring.ts#scoreFarmRun`
- **Entity-specific reality at this stage:** No entity-specific deviation re-verified at this stage; the shared machinery loop applies.

## Evidence matrix

| Gate | Current-source determination | Evidence class |
|---|---|---|
| Exposed | exactly one registry entry, provider-visible, correct phase/domain | source-verified |
| Reachable | prerequisites, cash/capacity and enabling tools are state-derived | source-verified |
| Executed | code path traced through handler → engine → scheduler | source-verified (runtime not re-probed) |
| Effective | intended crop/economic/risk variable is mutated from persisted truth | source-verified |
| Observable & recoverable | status/observation discloses state and next enabling tool; refusals non-destructive | source-verified |
| Settled & durable | ledger/NAV post once; invariants hold post-invoke and across ticks | source-verified |
| Repeatable & economical | second-cycle persistence is structural; no single seed proves profitability | source-derived / not re-probed |

## Findings open at this stage

### COMMON-04 — Low: Auction fees are applied by `auctionSettlement`, not by `auctionRealisedGrossCents`

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`auctionRealisedGrossCents` (`engine/machinery.ts:1560-1616`) returns gross = book × condition × hours × age × ±10% noise. The 3% commission and 15,000¢ transport are applied by `auctionSettlement` (`:1711+`), called from the sell/auction handlers. The prompt's single-function attribution is inaccurate; the split is documented in `lat.md/machinery-labor.md`. Re-verified source-verified.

**Fix:** Keep the split; correct the prompt/docs to cite `auctionSettlement` for fees and add a regression asserting net = gross − round(3%) − 15,000¢ (floored at zero).

- **Positive regression:** Auction quote with known book/condition: gross from the helper, net from settlement = gross − 3% − 15,000¢.
- **Negative regression:** Zero realised gross -> net clamped to 0 with no negative cash posting.


## Non-claims

No dispatcher execution, fixed-seed profitability, or cross-season run is claimed for this stage.
