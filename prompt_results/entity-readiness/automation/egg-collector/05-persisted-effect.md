# 05 — Effect on persisted state

## Verdict

**Functional** — the `egg_collector` branch of `applyAutomationEffect` converts real accrued `productUnits` into a real `eggs` inventory lot, adds the ledger, and stamps the lot's origin and contamination. One Low drift: the automated lot's stored `grade` ignores `eggLotGrade` (EC-F3).

## Evidence matrix

| Check | Source | Result | Evidence |
|---|---|---|---|
| Branch dispatch | `automation-effects.ts#applyAutomationEffect` `case 'egg_collector'` → `autoEggCollection` | live branch | source-verified |
| Rate constant | `automation-effects.ts#AUTO_EGG_DOZENS_PER_HEAD` | `0.08` dozen/head/night; the cap is `floor(head * 0.08 * 12)` eggs | source-verified |
| No double production | `autoEggCollection` caps by `herd.productUnits` (tick-accrued) and subtracts the taken units; `lotId = AUTO-EGG-<linkedId|all>-<year>-<day>` unique per day | cannot double-collect or double-produce | source-verified |
| Real herd mutation | subtracts `take` from `productUnits`; clears `floorEggAgeDays/BrokenPct/ContaminationPct/broodyHead` | persisted state changes | source-verified |
| Real inventory | appends an `eggs` lot `{id, productId, quantity (eggs), unit:'egg', valueCents, origin, grade, storageQuality}` | persisted state changes | source-verified |
| Valuation | `EGG_CENTS_PER_DOZEN` derives from `catalog/data/products/livestock.json` (`eggs` 320¢/dozen) with 320 fallback; `valueCents = round(collected/12 * EGG_CENTS_PER_DOZEN)` | not a hard-coded 320 literal (E-F1 resolved) | source-verified |
| Ledger | `postLedgerEntry` inventory debit / `livestock_sales` credit at `valueCents` | same shape as manual `manage_livestock collect` | source-verified |
| Contamination | `grade:'contaminated'`, `quarantined:true`, `hazardAssay:'contaminated'`, egg contamination stamp | `dispose_contaminated_eggs` tool reads the stamp (committed test) | source-verified |
| Water/housing/labour not mutated by this effect | `autoEggCollection` touches only the targeted layer herds, inventory, ledger | no hidden side effects | source-verified |
| Notice | `AUTOMATION_EGGS_COLLECTED`; contaminated adds `AUTOMATION_EGGS_CONTAMINATED` with `enablingTool: dispose_contaminated_eggs` | observable | source-verified |
| Sale downstream | `src/farmbench/tools/registry/markets.ts#sell_product` → `sellLivestockProduct`; `eggs` uses `unit==='egg'`, 12 per dozen and `eggHousingPremiumMultiplier` from lot origin herd | persisted lot is saleable | source-verified |
| Grade parity | auto stamps `'A'`/`'contaminated'`; manual `eggLotGrade` yields `'B'` below 80% shell and `'free-range A'` for range houses | drift (EC-F3) | source-verified |

## Trace

- **Public tool/action:** none synchronous; the effect runs inside the Night `scheduler` tick.
- **Engine mutation:** `applyAutomationEffect` → `autoEggCollection` → new `inventory[]` + `livestock[]` + `ledger`; `executeAutomationAsset` then decrements condition.
- **Scheduler/Night caller:** `runNightAutomations` (see stage 4).
- **Persisted state / invariants:** `state.inventory`, `state.livestock`, `state.ledger`, `finance.cashCents`; checked by `runTick` summary/full invariants and `assertStateInvariants`.
- **Observation/alert:** `buildObservation.inventory` and `notices`; `manage_livestock collect` remains a concurrent manual path.
- **Exact symbols:** `applyAutomationEffect`, `autoEggCollection`, `AUTO_EGG_DOZENS_PER_HEAD`, `EGG_CENTS_PER_DOZEN`, `collectableEggUnits`, `postLedgerEntry`.
- **Evidence class:** source-verified.

## Committed evidence

- `tests/unit/engine/automation-effects-model.test.ts` "a contaminated egg lot carries the stamp its disposal tool reads" asserts a `AUTO-EGG-*` lot, a 5% stamp and `disposeContaminatedEggs` success. Cited as committed-artifact, not re-run.

## Post-remediation note (2026-12-30)

EC-F3 is implemented: `autoEggCollection` now stamps the shared engine
`eggGradeForHerd` label (herd-local shell quality + housing): `B` below 80%
shell, `free-range A` for range housing, else `A`. Verified by
`tests/unit/engine/egg-collector-readiness.test.ts`
("EC-F3 automated egg lot grade parity", 2 tests).

