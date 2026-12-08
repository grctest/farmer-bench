# Findings and fixes - auto scraper

No runtime probe was run.

| ID | Severity | One line |
|---|---|---|
| AS-F01 | High | The scraper multiplies manure by 0.6 (destroying 40% of nutrient value) with no hygiene, health or storage benefit |
| AS-F02 | Low | Prompt's "test-only callers" suspicion refuted (no fix) |

## AS-F01 - Effect is a cost, not a benefit (High)

- Where: `src/farmbench/engine/automation-effects.ts#autoScraping`.
- Impact: manure is a nutrient asset (2c/kg, land-applicable); the Night handling wage is per head so removal saves nothing; no pen-cleanliness or welfare variable is changed. The agent pays 4,000,000c + 240,000c/yr for a nightly loss.
- Fix: transfer the removed share to manure storage/pasture credit (mass conserved) and add a persisted pen-condition benefit read by welfare/health; or document an intended environmental loss and remove the "benefit" framing.
- Positive regression: scraper on -> manure store increases by the removed kilograms and welfare improves; total manure mass conserved.
- Negative regression: scraper off -> manure stays on the herd with the same handling charge.

Re-verified: `src/farmbench/engine/automation-effects.ts:296-324` (0.6 multiply at 313); `src/farmbench/engine/livestock-constants.ts:53`; `src/farmbench/catalog/data/products/livestock.json:194-208` (source-verified).

Improved fix: use the existing pool authority rather than editing `herd.manureKg` directly. `src/farmbench/engine/manure-storage.ts#removeManureFromPool` (lines 392-439) draws from the canonical herd pool and keeps `manureStorageLastHerdKg` reconciled; credit the removed kilograms to a manure-storage facility (or pasture nutrient record) through the same storage authority, and add a persisted pen-cleanliness/welfare field consumed by health. The present branch bypasses the reconciliation stamp (`manureStorageLastHerdKg`), so the next `advanceManureStorageNight` (`manure-storage.ts:558-696`) can under-credit storage even after the scraper's deletion. Positive regression: removed kilograms appear in storage and `manureReconciliation` shows `fillKg` unchanged; negative regression: no storage facility -> the mass is credited to a pasture/soil nutrient record or the effect is refused with an enabling tool, never silently deleted.

## AS-F02 - Prompt's "test-only callers" suspicion refuted (Low, note)

The prompt asks to confirm or refute test-only callers for `automationServiceObservation`, `automationAssetConditionAlerts` and `lowGeneratorReserveAlert`. All three are called from live paths: `src/farmbench/tools/registry/operations.ts:768-769,864-866` and `src/farmbench/engine/observe-views.ts:3391,3431`.

Re-verified: same call sites (source-verified). No fix required.

## New findings (enhancement pass)

### NEW-01 (Medium) - A shared rule kind binds only the first matching asset

- Evidence class: source-verified.
- Where: `src/farmbench/engine/automation-profiles.ts:91-101` (`auto_scraper`) and `:136-147` (`egg_collector`) both declare `ruleKind: 'overnight_work_continuation'`; `src/farmbench/engine/automation-assets.ts#assetForRule` lines 313-328 returns the first matching asset; `src/farmbench/engine/automation.ts:682-739,745-783`.
- Why: with a scraper and an egg collector (or grain dryer) installed, one enabled rule without `assetId` binds whichever asset comes first in purchase order; the other asset is skipped as `no_enabled_rule` while still charging maintenance and labour. The ambiguity is only avoidable if the agent knows to pass `assetId` (`src/farmbench/tools/registry/operations.ts:434-470`), and nothing in the advisory says another asset shares the kind.
- Fix: make `ruleKind` unique per asset kind, require `assetId` when more than one installed asset shares a rule kind, or let one rule execute every matching serviced asset. Positive regression: scraper + collector + one `overnight_work_continuation` rule -> either both execute or `set_automation` refuses with the conflicting asset ids. Negative regression: a single installed asset behaves exactly as today.
- Shared: the same defect is recorded for the egg collector report; fix once in `assetForRule`/`set_automation`.

## Enhancement pass summary

Counts: **2 confirmed / 1 corrected / 0 invalidated / 1 new**.

| Disposition | Item |
|---|---|
| Confirmed | AS-F01 (High, mechanism and numbers unchanged) |
| Confirmed | AS-F02 (live callers) |
| Corrected | stage-09 "no resale handler traced" - `sell_automation` is live (`operations.ts:685-705` -> `automation-assets.ts:505-572`) |
| Also improved (not a finding) | AS-F01 fix now names `removeManureFromPool` and the reconciliation stamp; AS-F02 evidence cites exact live call sites |
| Invalidated | none |
| New | NEW-01 shared rule kind binds only the first asset |
