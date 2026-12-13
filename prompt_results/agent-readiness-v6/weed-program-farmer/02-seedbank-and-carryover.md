# Stage 2 - Seedbank and carryover

**Verdict: Executed and Effective in source. One Low model-disagreement between the advisory projection and live completion math.**

`createAgronomySystem` is a live tick system (`systems.ts:187`). Every field, managed or not, advances its seedbank from escape/control/cover-crop inputs and decays herbicide carryover by organic matter; both persist on the field across the year boundary.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | no dedicated tool; state is read by `scout_field`/`get_field_status` and alerts | `weedManagementAlerts` (`observe-alerts.ts:2265`) |
| Executed | Night agronomy system | `createAgronomySystem` (`agronomy.ts:1227`), registered `systems.ts:187` |
| Effective | seedbank advance | `advanceWeedSeedbank` (`soil.ts:1249-1264`) called at `agronomy.ts:1453-1463` with `days: 1/AGRONOMY_TICKS_PER_DAY` |
| Effective | escape condition | `escaped: stand !== undefined && !weedControl && stage !== 'failed'` (`agronomy.ts:1455-1459`) |
| Effective | cover crop | `cover_mix`/`alfalfa` stands reduce by `0.05/day` (`soil.ts:1257-1260`) |
| Effective | carryover decay | `decayHerbicideCarryover` (`soil.ts:1324-1345`): `0.02 + OM*0.006` daily, capped 0.5 |
| Effective | persistence | `agronomy.ts:1543`, `:1786` write both back onto the field each tick |
| Effective | completion control | `crop-operations.ts:1178-1205` (chemical multiplicative by efficacy; failed pass increases), `:1789-1809` (mechanical) |
| Observable | stage alert + projection | `weed:{field}:seedbank` and `weed_projection:{field}:seedbank` (`observe-alerts.ts:2266-2316`) |
| Settled | no ledger post in the dynamics themselves | Night charge path is separate (`agronomy-charges.ts`) |
| Repeatable | cross-year | field state persists; `projectWeedSeedbank` projects seasons |
| Runtime | one season | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Units are per-tick, scaled by elapsed days | `days` input (`soil.ts:1252-1257`) and `1 / AGRONOMY_TICKS_PER_DAY` (`agronomy.ts:1462`, `:1468`) | source-verified |
| Live caller never uses the `controlled` branch | `controlled: false` at `agronomy.ts:1459` | source-verified |
| Projection does use the `controlled` branch | `projectWeedSeedbank` (`soil.ts:1273-1322`) with one escape and one control per season by default | source-verified |
| Actual control is multiplicative by efficacy | `crop-operations.ts:1189-1205`, `mechanicalSeedbankAfter` (`:1789-1809`) | source-verified |
| Carryover decays faster on high-OM soil | `decayHerbicideCarryover` (`soil.ts:1341-1344`) | source-verified |
| Projection is advisory only | alert `settlementInput: false`, `basis: advisory-projection` (`observe-alerts.ts:2296-2315`) | source-verified |

## Gaps

- **WEED-02 (Low):** the one-season projection applies one flat `-0.18` control per pass (`soil.ts:1303-1318`), while live completion reduces the seedbank multiplicatively by measured efficacy (`crop-operations.ts:1189-1205` chemical, `application-constraints.ts:1079-1091` mechanical). The two models diverge in both directions: from 0.5 the projection says 0.38 while a full-rate pass leaves 0.25; from 0.1 the projection says 0.00 while a pass leaves 0.05. A pessimistic projection can scare off a worthwhile pass. Fix: project with the same completion functions (`efficacy`-scaled multiplicative reduction and `mechanicalSeedbankAfter`), or label the projection as a fixed one-escape/one-control assumption rather than actual passes.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
