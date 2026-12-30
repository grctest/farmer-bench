# Gate 7 — Recoverable at real cost

**Verdict: Pass (source-verified) with caveats.** The recovery actions exist and charge
real costs or time via the engine; none grants a free premium restore. The caveats are that
`clear_honey_residue` requires real evidence, `release_lien` requires payoff, and the
forced-liquidation path has no recovery because it is scoring-only (F5).

## Trace tuples

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | `manage_storage action:dry_batch`; `sample_lot`; `record_chain_audit`; `manage_livestock action:treat` (wait out withdrawal); `pay_off_lien` / `release_lien`; `appeal_contract_default` (buyer + evidence); `repair_machine`; `clear_honey_residue`; `dispose_refused_lot` (via outlet disposal); `dispose_contaminated_eggs`; `relist_machine_auction` |
| Registration / availability predicate | Registered tools (`manage_storage`, `sample_lot`, `release_lien`, `appeal_contract_default`, `repair_machine`, `dispose_contaminated_eggs`); phase predicates |
| Handler | `storage.ts` (dry/split), `markets-specialty.ts#sample_lot`, `finance-credit.ts` (lien), `market-channels.ts#appeal_contract_default`, `machinery.ts`/`machinery-auction.ts`, `species-husbandry.ts#dispose_contaminated_eggs` |
| Engine mutation | `wetLotSettlementAdjustment` (drying fee/shrink, `dryingFeePaidCents` credit capped), `lotGradeHoldQuarantineBlock`, `applyRepair` / `repairCompletionKey`, `recordLienRelease`, `clearApiaryResidueViolation`, `disposeRefusedLot`/`disposeContaminatedEggs` once keys |
| Scheduler / Night caller | `settleDueProcessing`; `autoResumeDecision`; Night cleanup of expiry; repair time via work scheduler |
| Persisted state | `dryingFeePaidCents`, `grade`/moisture after dry, `applications` (`LIEN_PAYOFF_PREFIX`, `LIEN_RELEASE_PREFIX`), `reputation` after appeal, machine `condition`/`status`, apiary `chemicalResidueViolation` false, disposal once-keys |
| Observation / alert | `enablingTool` on every refusal; `get_food_safety_status`; `saleableLots` post-recovery; `lienTool`; `repairQuoteBreakdown`; `apiary` hold countdown |
| Recovery action | Specifically: dry_batch charges catalog drying fee + shrink; sample_lot costs the catalogue fee if any and persists a new grade; wait-out consumes ticks; appeal costs 25,000¢ and needs evidence; repair costs parts/time; release requires payoff; disposal posts the 2,500¢ floor/5¢ per unit cap at 50,000¢ |
| Buyer / disposal gate | After recovery, the same gates re-evaluate state; no caller may clear `grade`, `holdUntilTick` or `price` directly (`LOT_OUTLET_OVERRIDE_KEYS`, `CALLER_ATTESTATION_ARG_KEYS`) |
| Ledger / NAV settlement | Recovery costs post to cash/losses/etc.; resale posts proceeds once; no double-charge because `dryingFeePaidCents`, `refused-lot-disposal:<lotId>`, `contaminated-egg-disposal:<lotId>`, and repair keys are once-only |
| Exact source symbol(s) | `src/farmbench/engine/market-sale-paths.ts#wetLotSettlementAdjustment`; `src/farmbench/engine/elevator.ts#wetLotSettlementAdjustment` (re-export/call); `src/farmbench/engine/food-safety.ts#disposeRefusedLot`, `#disposeContaminatedEggs`, `#clearApiaryResidueViolation`; `src/farmbench/engine/lender.ts#recordLienRelease`; `src/farmbench/engine/machinery.ts#repairCompletionKey`, `#applyIdempotentRepair` |
| Evidence class | `source-verified` |

## Recovery bounds recorded from source

- Dry batch: fee = quantity × catalog rate × moisture points above gate; shrink =
  points × catalog shrink%; already-paid credit capped at gross fee; no double billing.
- Disposal: `lotDisposalCostCents` = clamp(quantity × 5¢, floor 2,500¢, cap 50,000¢),
  once-keyed.
- Appeal: 25,000¢ filing fee, requires recorded default evidence; does not clear a
  score-band blacklist without the list path (returns `get_market_standing` as enabling
  tool when there is no appealable record).
- Lien: payoff artifact required before `recordLienRelease`; a refused release leaves the
  state unchanged.
- Apiary: `clearApiaryResidueViolation` requires disposal, an audited residue re-sample,
  or a passing lot re-sample; an active withdrawal clock still blocks.

Known limits: there is no recovery from `forcedLiquidationNav` (scoring) and no live
distressed sale (F5). An over-eager same-day custom-work replay can also pay twice (F4),
which is a settlement bug, not a recovery action.

Outcome: **Pass** for recovery at real cost.
