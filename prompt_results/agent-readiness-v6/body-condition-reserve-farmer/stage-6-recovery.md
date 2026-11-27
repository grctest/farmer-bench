# Stage 6: Recovery — body-condition-reserve-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

Reserve rebuilding, winter top-up, `manage_forage action=budget|status`, cover-day alerts and condition rebound after intervention.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Forage tools | `manage_forage` multi-action entry routes budget/status and feed actions | source-verified |
| Budget | `setForageBudget` persists intent; `forageCoverDays` derives cover | source-verified |
| Alerts | `forageAlerts` and `reserveAlerts` name actionable tools | source-verified |
| Night pass | `advanceForageNight` settles forage state | source-verified |
| Winter | `topUpWinterReserve` moves feed into the herd reserve | source-verified |
| Condition rebound | Night sufficiency improves condition via `conditionDrift` | source-verified |
| Enabling tool parity | Feed alerts now name registered `manage_livestock`/`manage_water` tools | source-verified |
| Ledger / NAV | Top-ups post cash once | source-verified |

## Positive path

An agent sets a forage budget, tops up winter reserves and sees cover days and condition recover next tick.

## Negative / guard path

The phantom `feed_livestock` hint is gone (**BC-01 closed**). No new defect at this stage.

## Exact source citations

- src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries
- src/farmbench/engine/forage.ts#setForageBudget#forageCoverDays#forageAlerts#advanceForageNight
- src/farmbench/engine/livestock-nutrition.ts#topUpWinterReserve
- src/farmbench/engine/livestock-reserves.ts#conditionDrift#reserveAlerts

## Evidence labels

**source-verified** for all rows. No **runtime-probed** claim.

## Stage-specific findings

None open at this stage.
