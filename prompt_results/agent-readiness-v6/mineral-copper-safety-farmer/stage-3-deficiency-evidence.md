# Stage 3 — Deficiency evidence (mineral farmer)

**Stage verdict: Fully functional.** `set_mineral_deficiencies` validates flags against a published set and effects derive from persisted flags; caller labels cannot create or clear economic effects without state-backed diagnosis (prior concern refuted).

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| `setMineralDeficiencies` validates flags | `livestock-nutrition.ts#setMineralDeficiencies:216` | source-verified | pass (refutes forged-flag concern) |
| State derived from persisted flags | `mineralStatus:161`, `mineralBalanceReport:292` | source-verified | pass |
| Aliases `set_deficiencies`/`record_deficiencies` | `manageLivestockFollowups:76` | source-verified | pass |

## Complete trace

- **Public tools / exact schema:** `manage_livestock action=set_mineral_deficiencies` (aliases), `deficiencyFlags`.
- **Registration / availability predicate:** `livestockToolEntries:81`; `availableToolsForState:715`.
- **Handler → engine:** `setMineralDeficiencies:216` validates and writes flags.
- **Scheduler / Night caller:** `applyMineralTick:109` consumes flags.
- **Persisted state / invariants:** flag set; `assertLivestock`.
- **Observation / alert:** reported deficiency flags.
- **Ledger / NAV:** no direct posting; health/NAV effects via herd.
- **Repeatability:** repeat flag updates.

No open finding at this stage.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/livestock-nutrition.ts#assessCopperRisk`.
Changed files: `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-constants.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`. Historical stage analysis above is retained; no runtime probe was run.
