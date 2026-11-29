# Stage 6: Recovery — body-condition-reserve-farmer

## Stage verdict

Fully functional

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | `manage_forage action=budget|status` + top-up tools | source-verified |
| Reachable | Forage/livestock domains | source-verified |
| Executed | `setForageBudget`/`topUpWinterReserve` + Night forage pass | source-verified |
| Effective | Budget intent reaches real feed and alerts | source-verified |
| Observable | Cover-day alerts + `reserveAlerts` | source-verified |
| Settled | Cash posted | source-verified |
| Repeatable | Winter top-up bounded | source-verified |

## Trace (source-verified)

Reserve rebuilding, winter top-up, forage budget/status, cover-day alerts (`forageAlerts`, `reserveAlerts`) and condition rebound are live; budget intent reaches real feed and alerts.

## Positive path

A budgeted winter top-up rebuilds cover and clears alerts.

## Negative / guard path

A no-forage herd shows an alert naming the enabling tool.

## Exact source symbols

- `engine/forage.ts#setForageBudget#forageCoverDays#forageAlerts#advanceForageNight`
- `engine/livestock-nutrition.ts#topUpWinterReserve`
- `engine/livestock-reserves.ts#reserveAlerts`

## Stage finding

- None.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.
