# Gate 6 — Observable and actionable

Verdict: **Pass (partial set)**.

| Alert | Code | Enabling tool | Evidence |
|---|---|---|---|
| Forage combustion | `FORAGE_COMBUSTION` | manage_forage / sell_forage (`src/farmbench/engine/forage.ts:791-793`) | source-verified |
| Bale blocked | `forageBaleBlockedNotice` | from bale result (`:1314`) | source-verified |
| Forage alerts | `forageAlerts` (`:1595`) | status | source-verified (symbol) |
| Bale combustion warning | `BALE_COMBUSTION_WARNING` | manage_forage (`engine/infrastructure-assets.ts:2861`) | source-verified |

Cut-window and calibration notices exist via `forageCutWindow` detail and calibration status; full enabling-tool resolution for every alert was not exhaustively checked.
