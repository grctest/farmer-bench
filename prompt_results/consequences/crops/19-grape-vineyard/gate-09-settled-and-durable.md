# Gate 9 — Settled and durable

**Verdict: Partial.** Ledger postings, lot consumption and NAV settlement are double-entry and idempotent; two residual issues remain (refused-lot NAV carrying value, `equipment` residual on removal) and replay was not runtime-probed. Evidence class: **source-verified**; runtime not probed.

## Trace tuple

| Tuple item | Source |
|---|---|
| Public tool / action + schema | establish, prune, thin, harvest, sell, remove, dispose (Gate 1–2 schemas) |
| Registration / availability predicate | phase + owner hour + funds + once-only guards |
| Handler | `perennialBlockToolEntries` invoke handlers |
| Engine mutation | `establishBlock` (397), `applyBlockWork` (611), `harvestBlock` (961), `sellPerennialFruitLot` (1124), `disposePerennialFruitLot` (1256), `removeBlock` (1324) |
| Scheduler / Night caller | `structuresWearNight` (condition reprice), `agronomy.ts:1402` (frost stamp); no settlement posting from Night |
| Persisted state | ledger lines, `finance.cashCents`, inventory, structures, block stamps, `lastPerennialHarvestYearIndex`, `lastPerennialRemovalYearIndex` |
| Observation / alert | `get_perennial_status`, NAV breakdown, `get_observation` |
| Recovery action | fresh calls after rejection; no retry loop |
| Buyer / disposal gate | as Gate 8 |
| Ledger / NAV settlement | `postLedgerEntry` (`ledger.ts:150`), `accountBalanceCents`, `computeNav` (`scoring.ts:1141`), `forcedLiquidationNav` (`:1358`) |
| Evidence | source-verified |

## Settlement ledger per action

| Action | Debit | Credit | Amount | Duplicate-call behaviour |
|---|---|---|---|---|
| establish | `equipment` | `cash` | `round(acres × 2,200,000 × costFactor)` | second call: `field.perennialBlock !== undefined` → `PRECONDITION_FAILED`; no posting |
| prune | `labor` | `cash` | `round(acres × 28,000)` | second call in same season → `PRECONDITION_FAILED`; no posting |
| thin | `labor` | `cash` | `round(acres × 26,000)` | second call in same year → `PRECONDITION_FAILED`; no posting |
| harvest | — | — | — | second call → `ALREADY_HARVESTED` (field-mark and yield-history guards); `DUPLICATE_LOT` checks the inventory id |
| sell | `cash` | `crop_sales` | `lot.valueCents` | lot consumed → retry `NO_SUCH_LOT`; no second posting |
| dispose | `losses` | `cash` | 2,500¢ | lot consumed → retry `NO_SUCH_LOT`; no second charge |
| remove | `cash` | `equipment` | `salvageValueCents` | block removed → retry `NO_PERENNIAL_BLOCK`; no second salvage |

`postLedgerEntry` refuses non-positive amounts (a zero amount is not accepted), which is why the removal path returns `UNKNOWN_STRUCTURE` rather than attempting a zero posting when the structure is missing (`perennial-blocks.ts:1338-1347`).

## NAV settlement

- Holding NAV (`assembleNav`, `scoring.ts:992`): `structures` bucket sums `structureNavBasisCents` (= `fullResaleValueCents` when stamped, else `resaleValueCents`); the environmental-quality bucket adds the negative `structureConditionCents` (= `resale − full`), so the block contributes its current condition-scaled resale. `inventory` adds `lot.valueCents` × 0.85 (holding) after the refused-lot haircut (which does not catch `sample` — F1). Cash adds the postings above.
- Forced-liquidation NAV (`forcedLiquidationNav`, `scoring.ts:1358`): structures haircut 0.5 (`FORCED_LIQUIDATION_HAIRCUTS` in `scoring.ts:1166`); the structure condition write-down is rescaled so wear is not counted twice (`structureConditionAdjustmentCents`, `scoring.ts:1037`).
- Removal: cash rises by salvage, the structure disappears from the `structures` bucket, and NAV falls by `navBasisCents − salvageValueCents` (the `removalHaircutCents` in the result); no compounded NAV.
- The block's `equipment` account is credited by the same salvage; the residual `establishmentCost − salvage` stays in `equipment` with no asset behind it (prior-audit F7, still open).

## Durability and replay

- All perennial state is plain JSON on `field`, `structures`, `inventory`, `ledger` and `extendedSystems.wellbeing`; a state snapshot carries the care stamps, yield history, block age inputs, frost/disease stamps, structure condition and field-level harvest/removal marks unchanged.
- Nothing on the year rollover consumes or rewrites a lot, ledger line or structure; the only periodic writers are `structuresWearNight` (condition/resale), the Night frost stamp and the wellbeing hour reset.
- Duplicate-call, retry and rollover idempotency is **source-verified by guard logic**, not runtime-probed (no fixed-seed probe was authorised).

## Defects

1. **Refused-lot NAV settlement is not settled with the outlet truth (F1, High)** — a refused `sample` lot keeps 0.85 × book value until it is disposed; disposal then posts a 2,500¢ loss and drops the inventory.
2. **`equipment` residual on removal (still open)** — after establish + wear + remove, `establishmentCost − salvage` remains in the `equipment` ledger account although no asset exists; cash and NAV are unaffected but the books carry a phantom asset with no disposal-loss posting.
3. **Forced-liquidation cost of a block** — the 0.5 structures haircut is applied to the full basis and corrected for the condition write-down in the same NAV; a removal at resale (0.94 after a year) is more favourable than the forced-liquidation mark (0.5), so removal is the better exit in a forced basis. This is consistent with the published haircut table, not a defect.

## Gate verdict

- Settled and durable: **Partial** — postings are exactly-once and double-entry; refused-lot NAV and the equipment residual break full reconciliation.

