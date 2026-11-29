# Stage 2 — Purchase and scale gate (robotic milker, rerun3)

Verified current: `buyAutomationAsset` rejects scale/cap/funds/duplicate, mints `AUTO-ASSET-<n>`, posts equipment/cash once. Verdict: fully functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Gates | `automation-assets.ts#buyAutomationAsset` (`SCALE_NOT_MET`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`) | source-verified | pass |
| Dairy-head scale | `scaleForAsset` with `targetSpeciesIds=['dairy_cow']` | source-verified | pass |
| Duplicate guard | `ALREADY_INSTALLED` | source-verified | pass |
| Single posting | `postLedgerEntry` equipment/cash once | source-verified | pass |

## Full trace

- **Tool/action:** `buy_automation(assetKind:'robotic_milker', linkedId?)`.
- **Handler:** all gates before posting; generator install not applicable to this kind.
- **Ledger/NAV:** cash debited once; equipment NAV once.

## Findings / now-fixed

- No current finding at this stage.
