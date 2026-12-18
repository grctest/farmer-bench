# Stage 9 — Harvest execution and quality grading

**Verdict: fully functional.** All claims source-verified.

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
|---|---|---|
| Hand-pick/high-labour work order binds crew, hours, cash | `capacity.ts#HAND_HARVEST_LABOUR.pumpkin` (3/8/12,000¢:172-178); `registry-work-order-harvest.ts:577-601`; `crop-completion.ts:1645-1704` | source-verified |
| Cannot complete without required labour capacity | `handHarvestCrewCovers` gate → `QUEUED` `HAND_HARVEST_CREW_REQUIRED` with enabling tools | source-verified |
| Cutting/bruising damage graded | `harvestQualityOverlay` `handHarvestHandling` (`crop-quality.ts:884-919`); `harvestToInventory` `handlingBruise` (`harvest.ts:865-879`); `bruisePct` on lot; `GRADE_DISCOUNTS` | source-verified |
| 25,000 lb/ac persisted as integer pounds | `pumpkin.json:59-62`; `harvest.ts#harvestToInventory:843-849` (`Math.round`, `Number.isSafeInteger`); `stand.yieldUnit` from catalog (`crop-completion-harvest.ts:1440`) | source-verified |
| Grade and dockage stored on lot | `crop-completion-harvest.ts:1440-1469` (`grade`, `valueCentsPerUnit`, dockage in report); `harvest.ts:912-926` lot fields | source-verified |
| Rejected work rolls back, no minted lot | `harvestToInventory` throws on cover/no-price/invalid quantity; `maybeActivateCropWorkOrder` proposal semantics; `scheduler` once-keys | source-verified |
| No combine header / `applyCombineLoss` required for pumpkins | `headerMismatchOutcome` only when `headerMismatch === true` (`harvest.ts:839-846`); hand-harvest path does not set it; `combineLossApplied` only on grain path | source-verified |
| Nutrient export reconciles against soil pool | `crop-nutrients.ts#settleCropNutrientsAtHarvest` capped by available pool; `soil.ts#nutrientMassBalance` | source-verified |

## End-to-end trace

| Gate | Trace |
|---|---|
| **Exposed** | `harvest_field` / `start_work_order` / `activate_work_order` / `manage_harvest` (crew), `get_action_capacity`, `get_field_status`. Provider schemas from `TOOL_REGISTRY`/fallback arg keys. |
| **Reachable** | Crew gate (`handHarvestCrewCovers`) and frost gate must pass; otherwise order is `QUEUED` with an enabling tool. Seed/labour/machine bind before completion. |
| **Executed** | `applyHarvestCompletion` computes biological yield from `yieldPotentialPerAcre × cumulativeQuality`, applies pollination/bee-hazard/frost/bruise/quality factors, then `harvestToInventory` mints one integer-pound lot per order id with grade, value, bruise, storageQuality and programme identity. |
| **Effective** | Rough picking stamps 18% bruise (`harvest.ts:866-869`), which caps grade (`settledLotPriceCents` bruise rules: bruise ≥25 → `sample`, ≥10 → `US No. 2`) and raises holding rot. Careful picking preserves sound grade. |
| **Observable / recoverable** | Harvest summary `manage_harvest status` returns `harvestSummaries`; observation explains limiters/qualitySplit; a rejected order stays a proposal/queue, not a paid no-op. |
| **Settled / durable** | Ledger posts hand-labour debit once per order; inventory and harvest summary persist; `assertHarvestSummaryState` and `assertStateInvariants` validate. |
| **Repeatable** | One lot per order id with deterministic `id`; replay cannot mint a second lot or double-charge labour. |

## Finding

- **PU-08 (Low)** — ledger memo says "Flower cut labour" for a pumpkin harvest;
  accounting is correct, label is wrong. See `findings-and-fixes.md`.
