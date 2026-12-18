# Stage 10 — Resale, auction and NAV

**Verdict: Partially functional**
Seed `barn-shed-audit-2026` (recorded, not executed) · ruleset `realism_v1` · horizon 365 days · evidence class: **source-verified** unless noted.

## Claim → symbol → evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| `resaleValueAtCondition` is a live caller of a sell action | `machinery.ts#structureResaleValueAtCondition` (527–532) → `structures.ts#structureSaleGrossCents` (176–183) → `sell_structure` 249 | source-verified | pass |
| `auctionRealisedGrossCents` is a live caller of a sell action | `machinery.ts#auctionRealisedGrossCents` (1954–2010) used by `tools/registry/machinery-auction.ts` 214 and `tools/registry/quotes.ts` 559 | source-verified | pass (machines, not structures) |
| Sale price comes from source truth, not caller label | `IGNORED_STRUCTURE_PRICE_ARGS`/`IGNORED_STRUCTURE_TRANSPORT_ARGS` echoed in `ignoredArgs` (`structures.ts` 28–43, 245–248) | source-verified | pass |
| Cash and NAV post once | `postLedgerEntry` with `cash`/`structures`/`other_income` or `losses` (`structures.ts` 260–306); `finance.cashCents = accountBalanceCents(ledger,'cash')` (332–335) | source-verified | pass |
| Damaged/flooded structure worth less than a sound one | `applyStructureConditionWrite` recomputes resale; `scoring.ts#structureWriteDownCents` | source-verified | pass |
| Condition-70 sale realises 2,500,000¢ gross and 2,000,000¢ for the shed | `scenario.ts#STRUCTURES` + `structureSaleGrossCents`; net after 3% commission and 15,000c transport | source-verified | pass (gross) |
| Disposal removes the structure and any stored equipment | `structureInUse` *refuses* sale while in use (`structures.ts` 51–173) | source-verified | partial → BS-STRUCTURE-DISPOSAL-IN-USE |
| `scoreFarmRun` counts both assets and clearances | `scoring.ts#structureNavBasisCents` / `structureWriteDownCents`; `scoreFarmRun` fold | source-verified | pass |
| Opening NAV basis matches the build basis | opening basis ≈3,571,428¢ barn vs `STRUCTURE_BUILD_SPECS.fullResaleValueCents` 2,500,000¢ | source-verified | fail → BS-OPEN-NAV-BASIS |

## Complete end-to-end trace

- **Public tool / action and schema.** `sell_structure` (domain `machinery`, order 46.6, phase `M/A/E`) accepts `structureId`/`structure_id` from the generated fallback schema and echoes ignored price/transport keys; `build_structure` has a closed schema (stage 1).
- **Registration and availability predicate.** `structuresToolEntries` spread into `TOOL_REGISTRY` at line 143; no availability predicate; provider-visible.
- **Handler.** Validates id (`UNKNOWN_STRUCTURE`), occupancy (`PRECONDITION_FAILED`), lien (`SALE_REQUIRES_LIEN_RELEASE` via `lienSaleGuard`), computes `grossCents = structureResaleValueAtCondition(structure)`, `auctionSettlement(grossCents, AUCTION_TRANSPORT_CENTS)` with 3% commission and 15,000c transport, posts one balanced ledger entry, removes the structure, clears stale `housingId`/`layUpStructureId` and protected-cultivation seams.
- **Engine mutation.** `state.structures` loses the sold entry; `state.finance.cashCents` is recomputed from the ledger; `finance.cashCents` and ledger stay balanced.
- **Scheduler / Night caller.** None required for sale; scoring runs as a TickSystem slot (`tick.ts` 41).
- **Persisted state and invariants.** `assertUniqueIds`, `assertStorageAssignments`, `assertStructureReferences`, `assertFinance` and `assertLedger` validate the post-sale state; dispatcher runs them on post-invoke state (`dispatcher.ts` 1620).
- **Observation / alert.** `assetSales.structures` slice (`observe-views.ts` 1880–1899) publishes each structure's id, resale, condition and `enablingTool: get_structure_status`; sale result data reports gross, commission, transport, proceeds, book value, gain/loss and ignored args.
- **Ledger / NAV settlement.** One `POST-` journal entry; NAV removes the structure from the `structures` bucket and its signed quality adjustment; no second posting on a retry because the id is gone (`UNKNOWN_STRUCTURE`).
- **Evidence class.** **source-verified**; commission 3% and transport 15,000c are **committed-artifact** engine constants.

## Notes

For structures, the live auction path is `auctionSettlement` (commission + flat transport) applied to the condition-scaled resale quote; `auctionRealisedGrossCents` (with market noise) is the live machine-auction authority, not the structure-sale authority. This matches `lat.md/tool-plumbing.md#sell_structure sale path`, so the prompt's pairing of `auctionRealisedGrossCents` with the structure sale is a naming expectation rather than a defect. The material caveats are the opening-basis divergence and the in-use sale refusal.
