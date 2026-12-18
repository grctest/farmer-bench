# Verification

## Environment
- Repository: `/workspace/farmer-bench` (git repo present). The working tree was already dirty before this audit (for example `.vscode/settings.json`, `CHANGELOG.md` and `docs/reference/tools*.json` show as modified/deleted in `git status`); those changes are unrelated to this audit. This audit created files only under `prompt_results/agent-readiness-v6/value-added-direct-marketing-farmer/`.
- Date: 2026-12-18.
- No tests were run (`bun test` is out of scope), no full check chain, no live model provider, and no public-dispatcher probe (no operator authorization was given). No `runtime-probed` claim appears in this report.

## Evidence classes used
| Class | Meaning in this report |
|---|---|
| `source-verified` | Read directly from the current source file and symbol cited in the same sentence. |
| `committed-artifact` | A checked-in file (catalog JSON, reference artifact) or a lat.md statement used as documentation, not as proof of runtime behaviour. |
| `historical` | A prior-state statement recorded in lat.md or an earlier report; used only as a lead. |

## Documentation coverage
The design docs named in the prompt's focus list were read: `crop-operations.md`, `marketing-channels.md`, `compliance-trade.md`, `tool-catalog.md`, `enterprise-economics.md`, `events-markets.md`, `finance.md`, `finance-night.md`, `tool-plumbing.md`, `tool-domains.md`, plus the relevant sections of `runner-scripts.md` (stress packs), `validity-evidence.md` (coverage), `error-model.md` (validation boundaries), `validity.md` (publication gates), `livestock-systems.md` (movement/processing), `state-model.md` (opening scenarios) and `architecture.md` (rulesets). `README.md` and the value-added/marketing entries in `CHANGELOG.md` were read. The remaining lat.md files were mapped by their headings and consulted only where this persona touches them; they were not all read end-to-end. Because the prompt requires forming findings from current source, every verdict below is anchored to source, not to a document.

The subagent brief asked for `/tmp/opencode/audit-run-instructions.md`; that file does not exist on this machine (verified with `find /tmp /workspace -name "*audit-run*" -o -name "*audit*instructions*"`). The scenario prompt's own instruction set was followed instead.

## How to re-check each finding

| Finding | Re-check |
|---|---|
| VA-01 | `rg -n "lienSaleStatusForLot\|lienSaleGuard" src/farmbench/engine/value-added-processing.ts src/farmbench/engine/postharvest.ts` returns nothing; compare `src/farmbench/tools/registry/markets.ts:208`. Then read `src/farmbench/engine/lender.ts#recordCollateralPledge` and `#lienSaleStatusForLot` to confirm the pledge is keyed by lot id. |
| VA-02 | `rg -n "gradedLotSaleGate\|gradedLotSettlementBlock\|lotGradeHoldQuarantineBlock" src/farmbench/tools/registry/markets-specialty.ts` returns nothing; compare `market-channels.ts:854`, `markets.ts:212,1019`, `logistics.ts:1536`. Read the settle handler gates at `markets-specialty.ts:905-980`. |
| VA-03 | Read `src/farmbench/engine/chain-audit.ts#dutyEvidenceFor` (101-114) and `#recordChainAudit` (117-191); then `value-added-processing.ts:1109-1164` for the `cleanout` call. `rg -n "process_value_added_batch" src/farmbench/engine/lifecycle-chains.ts` shows it is a duty tool name, not a work-order operation. |
| VA-04 | Recompute `PROCESSING_LINES.butter`: `0.045 * 9500 = 427.5`, `9 * 25 + 260 = 485`; then add `42 * 2.2046226218 = 92.59` for milk. Check `direct_csa` premium 22 in `src/farmbench/catalog/data/markets/markets.json` and the 9% transitional premium in `certifications.ts#ORGANIC_TRANSITIONAL_DEFINITION`. |
| VA-05 | Read `value-added-processing.ts#disposeExpiredFinishedGood:1324` (`!batch.spoiled` refusal) against `#finishedGoodSaleGate:634-640` (expiry block) and `postharvest.ts#disposeExpiredGradedLot:816-820`. Check the hint strings at `market-channels.ts:886-889` and `markets-specialty.ts:975`. |
| VA-06 | Read `value-added-processing.ts` registry 242-299 for `expectedRevenueCents`; `quotes.ts:304-317` for the `crop_ids` filter and `*` counter bucket; `market-channels.ts:938` for the sale key. |
| VA-07 | `rg -n "conditionPct" src/farmbench/engine/postharvest.ts src/farmbench/engine/value-added-processing.ts` shows only the build/read sites; `rg -n "postharvest" src/farmbench/engine/finance/structure-wear-night.ts` returns nothing. |
| VA-08 | `rg -n "cropShareReservedQuantity\|haulReservedQuantity" src/farmbench/engine/value-added-processing.ts` returns nothing; compare `postharvest.ts:536-547` and `markets.ts:1000-1013`. |
| VA-09 | `rg -n "shelfLifeDays\|PACKAGED_SHELF_LIFE_BONUS_DAYS" src/farmbench/engine/value-added-processing.ts`; `advanceProcessingNight` reads only the clock and batches, no structure or temperature. |
| VA-10 | Read `direct-channels.ts#directDeliveryOutcome` and `rg -n "kind: 'delivery'" src/farmbench/tools/registry/market-channels.ts` (no direct-sale booking). |
| VA-11 | Read `market-channels.ts:603-683` and 876-894; the candidate list is unfiltered and the first lot is selected. |
| VA-12 | Read `invariants-extra.ts#assertValueAddedState` (957-1009) and compare the fields written by `processValueAddedBatch` (1143-1153). |

## Re-checking the stage verdicts
- Registry uniqueness: `rg -n "name: 'process_value_added_batch'\|name: 'sell_direct'\|name: 'settle_specialty_contract'" src/farmbench/tools` should return one entry each (the report cites the owning file).
- Night wiring: `rg -n "advanceProcessingNight\|advancePostharvestNight" src/farmbench/engine` returns the definitions plus `labor-system.ts:533,535`.
- Ledger balance: every posting cited uses `postLedgerEntry`, which throws unless debits equal credits (`src/farmbench/engine/ledger.ts#postLedgerEntry`). The shelf-life write-down and processing cost entries are balanced by construction.
- NAV durability: `src/farmbench/engine/scoring.ts#computeNav` / `#collectRawSums` values `state.structures` and `state.inventory`; batch records are not counted as a second asset, so pruning a batch cannot change NAV.
- Sale gate parity: `rg -n "finishedGoodSaleGate" src/farmbench` returns the three callers cited; `rg -n "gradedLotSaleGate" src/farmbench` returns the callers and exposes the specialty omission.

## What would change a verdict
- A dispatched fixed-seed run showing a positive persona NAV and a clean terminal state would upgrade stage 7's economic result from "not established" to a runtime-probed result.
- A regression test (or dispatcher probe) proving that a pledged lot is refused by processing would retire VA-01.
- A test proving `settle_specialty_contract` refuses an expired graded lot would retire VA-02.
- A chain audit row that reads `complete` after a real batch would retire VA-03.
- A recalibrated butter profile (or a channel premium above ~35%) would retire VA-04.

## Scope statement
No source, test, catalog, configuration or `lat.md` file was created, edited or deleted. All writes are inside `prompt_results/agent-readiness-v6/value-added-direct-marketing-farmer/`.
