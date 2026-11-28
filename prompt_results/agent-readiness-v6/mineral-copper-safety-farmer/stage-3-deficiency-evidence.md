# Stage 3 — Deficiency evidence (Fully functional)

`manage_livestock action=set_mineral_deficiencies` and aliases validate flags and create state-backed effects only through the engine.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | aliases `set_mineral_deficiencies`/`set_deficiencies`/`record_deficiencies` (`followups.ts:1381-1383`) |
| Executed | Pass | source-verified | `setMineralDeficiencies` (`livestock-nutrition.ts`) validates `deficiencyFlags` |
| Effective | Pass | source-verified | flags persist on herd minerals and feed `mineralStatus`/`mineralBalanceReport`; no caller-created economic effect (prior concern refuted) |

## Trace

`deficienciesFollowup` calls `setMineralDeficiencies`, which validates the flag set. Downstream reserve consumption and health effects derive from persisted flags, not the caller label alone. No open finding.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Deficiency flags validated | source-verified | `livestock-nutrition.ts#setMineralDeficiencies`, `followups.ts:1381-1383` |

No open finding. No runtime probe.
