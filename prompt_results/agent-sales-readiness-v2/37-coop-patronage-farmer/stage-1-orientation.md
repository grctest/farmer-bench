# Stage 1 - Orientation

Does observation and finance expose membership, equity balance and patronage due?

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed - tool | `get_coop_equity` (`src/farmbench/tools/registry/finance.ts:1809-1849`, action `get_coop`, phase `*`) | source-verified |
| Exposed - observation | co-op block in `buildObservation` (`src/farmbench/engine/observe.ts:3370-3425`) | source-verified |
| Exposed - slice | `coopPatronage` slice (`src/farmbench/engine/observe-views.ts:1302-1306`) | source-verified |
| Reachable | No availability predicate; callable in every phase | source-verified |
| Effective | equity, haircut value, shares, standing, capital call, cash patronage, cooldown reported | source-verified |
| Observable gap | no `delivered - patronized` patronage due, no `lastPatronageYearIndex` in `get_coop_equity` | source-verified |

## Trace

- Tool: `get_coop_equity` returns `valueCents` from `coopEquityValueCents`, `equityCents`, `haircutPct`, `shares`, optional `departed.cooldownDaysRemaining`, and echoes `ignoredArgs`.
- Observation: `observe.ts:3402-3423` publishes `coop { equityCents, valueCents, membershipShares, capitalCallCents, cashPatronageCents?, standing, band, enablingTool, prerequisite, cooldownDaysRemaining, retainedMarginCents }`.
- Alerts/deadlines: `coop_capital_call` scheduled items surface in the observation enabling-tool logic (`observe.ts:3382-3400`); `get_upcoming_obligations` includes `coop_capital_call` (`src/farmbench/engine/finance/obligations-night.ts:55`).

## Result

Partial. Membership, equity and haircut value are observable; patronage due is not. The settlement year is observable via `get_coop_status` (`src/farmbench/tools/registry/observe.ts:1562`, `src/farmbench/engine/observe-views.ts:1305`) but not via `get_coop_equity` (F37-07, corrected in the enhancement pass).
