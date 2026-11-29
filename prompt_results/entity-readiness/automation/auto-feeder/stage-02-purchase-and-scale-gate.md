# Stage 2 — Purchase and scale gate (auto feeder, rerun3)

Verified current: `buyAutomationAsset` rejects `SCALE_NOT_MET`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` and duplicates, mints `AUTO-ASSET-<n>`, posts equipment/cash once. Verdict: fully functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Scale/cap/funds gates | `automation-assets.ts#buyAutomationAsset` (`:162-170`) | source-verified | pass |
| Duplicate guard | `ALREADY_INSTALLED` (`:154-161`) | source-verified | pass |
| Id mint | `AUTO-ASSET-${assets.length+1}` (`:172`) | source-verified | pass |
| Single posting | `postLedgerEntry` equipment debit/cash credit once (`:179-195`) | source-verified | pass |

## Full trace

- **Tool/action:** `buy_automation(assetKind:'auto_feeder', linkedId?)`.
- **Handler:** all gates before posting; generator install only for generator kind.
- **Ledger/NAV:** cash debited once; equipment NAV once.
- **Rejection:** specific codes, no posting on failure.

## Findings / now-fixed

- No current finding at this stage.
