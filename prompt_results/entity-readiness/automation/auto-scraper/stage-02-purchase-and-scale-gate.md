# Stage 2 — Purchase and scale gate (auto scraper, rerun3)

Verified current: `buyAutomationAsset` rejects scale/cap/funds/duplicate, mints `AUTO-ASSET-<n>`, posts equipment/cash once; min 60 head computed from real herd state. Verdict: fully functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Gates | `automation-assets.ts#buyAutomationAsset` (`:162-170`) | source-verified | pass |
| Duplicate guard | `ALREADY_INSTALLED` (`:154-161`) | source-verified | pass |
| Id mint | `AUTO-ASSET-${assets.length+1}` (`:172`) | source-verified | pass |
| Single posting | `postLedgerEntry` equipment/cash once (`:179-195`) | source-verified | pass |

## Full trace

- **Tool/action:** `buy_automation(assetKind:'auto_scraper', linkedId?)`.
- **Handler:** `scaleForAsset` counts head from persisted herds; all gates before posting.
- **Ledger/NAV:** cash debited once; equipment NAV once.

## Findings / now-fixed

- No current finding at this stage.

## Renewal (current source, 2026-11-30)

**Stage 2 — Purchase and scale gate (auto scraper, rerun3)** is **fully functional** against current source. Live symbols for this path include `buyAutomationAsset`, `assetForRule`, `boundAssetIdsForRules`, `useAutomationAsset`, `serviceAutomationAsset`, `sellAutomationAsset`, `runNightAutomations`, `automation-effects.ts#autoScraping`, `get_automation_status`, `buildObservation`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
