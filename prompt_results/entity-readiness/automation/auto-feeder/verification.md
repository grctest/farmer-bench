# Verification — auto feeder (rerun3, 2026-11-28)

## Method

Source-first re-derivation by direct reads of current `src/farmbench/**` and `lat.md/**`; no semantic-search API, no `bun test`/full check chain/live provider, no fixed-seed public-dispatcher probe.

## Evidence classes

- **source-verified** — direct read of the current symbol; basis of every finding.
- **committed-artifact** — dated prior audit output used only for finding-ID continuity.
- **historical** — stale prior claim (none promoted here).
- **runtime-probed** — none; no runtime success or profitability claimed.

## Verification results

| Area | Current source evidence | Class |
|---|---|---|
| Profile values / caps | `automation-profiles.ts#AUTOMATION_ASSET_PROFILES`, `automation-assets.ts#MAX_AUTOMATION_ASSETS=20/#scaleFor` | source-verified |
| Purchase gates / id / posting | `automation-assets.ts#buyAutomationAsset` | source-verified |
| Rule reachable | `state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS`, `assetForRule` | source-verified |
| Advisory / power / unbound | `automation.ts#runNightAutomations`, `boundAssetIdsForRules` | source-verified |
| 2 kg/head effect | `automation-effects.ts#autoFeed/#AUTO_FEED_KG_PER_HEAD` | source-verified |
| Wear/service/load | `automation-assets.ts#useAutomationAsset/#serviceAutomationAsset/#automationLoadKw` | source-verified |
| `applied` over-report | `automation.ts:579/:623` | source-verified (AF-03) |
| Target scope | `automation-effects.ts#scopedHerds` | source-verified (AF-04) |
| Live alert callers | `operations.ts`, `observe-views.ts` | source-verified (AF-02 doc) |
| Ledger/NAV/invariants | `ledger.ts`, `scoring.ts#automationCapitalCents`, `state/invariants.ts` | source-verified |

## Recent source change (source-verified, not a resolved finding)

- `boundAssetIdsForRules` gates the asset loop (`no_enabled_rule` for unbound assets) — partial mitigation of AF-04 only.
- `NO_OP_EFFECT_CODES` expanded; `didWork` correct but `applied` still uses note count — AF-03 remains current.

## Limits

No runtime evidence; no seed-specific profitability claim; four source gaps remain current.
