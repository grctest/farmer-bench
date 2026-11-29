# Verification — robotic milker (rerun3, 2026-11-28)

## Method

Source-first re-derivation by direct reads of current `src/farmbench/**` and `lat.md/**`; no semantic-search API, no `bun test`/full check chain/live provider, no fixed-seed public-dispatcher probe.

## Evidence classes

- **source-verified** — direct read of the current symbol; basis of every finding and resolved item.
- **committed-artifact** — dated prior audit output used for the RM-01 comparison.
- **historical** — the prior "set_milking unreachable" claim, which no longer reproduces.
- **runtime-probed** — none; no runtime success or profitability claimed.

## Verification results

| Area | Current source evidence | Class |
|---|---|---|
| Profile values / caps | `automation-profiles.ts#AUTOMATION_ASSET_PROFILES.robotic_milker` | source-verified |
| Purchase gates / posting | `automation-assets.ts#buyAutomationAsset` | source-verified |
| `set_milking` reachable | `state/advanced-systems-state.ts:376`, `operations.ts`, `automation.ts:522-530/:586-587` | source-verified (RM-01 resolved) |
| Advisory / power / unbound | `automation.ts#runNightAutomations`, `boundAssetIdsForRules` | source-verified |
| Stamp-only effect | `automation-effects.ts#autoMilking`, `dairy-operations.ts#milkAndBlock` | source-verified (RM-02) |
| Wear/service/load | `automation-assets.ts#useAutomationAsset/#serviceAutomationAsset/#automationLoadKw` | source-verified |
| `applied` over-report | `automation.ts:579/:623` | source-verified (RM-03) |
| Live alert callers | `operations.ts`, `observe-views.ts` | source-verified (RM-05 doc) |
| Ledger/NAV/invariants | `ledger.ts`, `scoring.ts#automationCapitalCents`, `state/invariants.ts` | source-verified |

## Now-fixed verification

- **RM-01 resolved**: prior "advertised but unreachable" claim is historical/committed-artifact; current rule kind, validation and Night routing are source-verified. No runtime probe.
- `NO_OP_EFFECT_CODES` expanded; `didWork` correct but `applied` unchanged — RM-03 remains current.

## Limits

No runtime evidence; no seed-specific profitability claim; four source gaps remain current.
