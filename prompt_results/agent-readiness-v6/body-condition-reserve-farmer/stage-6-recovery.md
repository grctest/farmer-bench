# Stage 6: Recovery — body-condition and reserve farmer

## Stage verdict

Fully functional (source-verified).

## Scope

Reserve rebuilding, winter top-up, `manage_forage action=budget|status`, cover-day alerts and condition rebound after intervention.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Forage budget/status and herd reserve tools are registrations | source-verified |
| Reachable | Forage/livestock domains | source-verified |
| Executed | `setForageBudget`/`topUpWinterReserve` mutate state | source-verified |
| Effective | `forageCoverDays`/`forageAlerts` drive real feed and alerts | source-verified |
| Observable | Cover-day alerts and enabling tools published | source-verified |
| Settled | Top-up cash/ledger posts | source-verified |
| Repeatable | Repeat budget/status cycles | source-verified |

## Positive path

A forage budget and winter top-up rebuild cover days and condition rebounds after a shortfall.

## Negative / guard path

`reserveAlerts` now names a registered enabling tool (`manage_livestock`), closing the prior phantom-tool gap (BC-01).

## Exact source citations

- src/farmbench/engine/forage.ts#setForageBudget#forageCoverDays#forageAlerts#advanceForageNight
- src/farmbench/engine/livestock-nutrition.ts#topUpWinterReserve
- src/farmbench/engine/livestock-reserves.ts#reserveAlerts
- src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.
