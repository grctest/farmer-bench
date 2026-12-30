# Stage 1 — Orientation

**Verdict: Partially functional (source-verified; not runtime-probed).**

Seed 1, ruleset `realism_v1`, canonical opening farm (`scenario.ts:516`), 365-day horizon. Opening livestock `H-001` (layer, 60 head) makes the `livestock` domain active.

## Tool surface and trace

| Gate | Public tool / action | Schema & registration | Handler | State / mutation | Observation | Evidence |
|---|---|---|---|---|---|---|
| Exposed | `get_herd_status` (`*`) | `foundation.ts:145-186`; placeholder entry, phase `*`, domain `livestock`; generated closed schema | `foundation.ts:1161-1229` → `herdStatus` `:315+` | read-only | returns `herds[]` with `feedReserveKg`, `waterReserveL`, `herdRationStatus`, `bunkCmPerHead`, `withdrawal`, alerts | source-verified |
| Exposed | `manage_livestock` (`M/A/E`) | `livestock.ts:131-140`; `available: state.livestock.length > 0`, `prerequisite: 'livestock'` | `registry-livestock.ts#manageLivestock:257`; `inspect` at `:268`, `reserves` in `registry-livestock-depth.ts:217-243`, `growth_curve` at `:200-215` | read-only | per-herd / per-animal scope; reserves report | source-verified |
| Exposed | `get_winter_ration` (`*`) | `field-work.ts:1991-2028`; phase `*`, read-only, domain `field_work` | same entry `invoke` | read-only | `ration`, `waterHeated`, `enablingTool`, `heatingEnablingTool`, `shelterEnablingTool` | source-verified |
| Reachable | All three | `get_herd_status` needs no herd (empty array when none); `manage_livestock` gated on `livestock`; `get_winter_ration` returns `NOT_FOUND` for an unknown `herdId` | — | — | — | source-verified |
| Resulting read is state-derived | `herdRationStatus` | `livestock-ration.ts:1547-1577` | `evaluateRation` + `reserveQualityReport` + `publishedCoverDays` | reads `feedLot.components`, `feedReserveKg`, `waterReserveL`, weather | feed/water days remaining, completeness | source-verified |
| Next action named | alerts only | `reserveAlerts` names `manage_livestock` action `feed` (`livestock-reserves.ts:830-838`); freeze alert names `manage_water` (`:840-846`); tick notice names `heat_trough`/thaw (`livestock-tick.ts:408-436`) | — | — | `herdRationStatus` itself names no next action (RF-04) | source-verified |

## Friction and defects

- **RF-04** — `herdRationStatus` publishes coverage numbers but no `enablingTool`/`enablingAction`; the stage brief asks that the reading name the next feeding or water action.
- **RF-05** — `manage_livestock action=reserves` and `get_winter_ration` accept caller-supplied `tMinC`/`heatedWater`/`shelterKind`, overriding the state-derived thermal reading. `get_winter_ration` also reads `silageQuality` which the closed generated schema does not admit.
- **RF-03** — `herdDecisionProjection.nutrition` and `reserveAlerts` compute feed/water cover from the generic 5 kg / 30 L defaults, not the species catalog need (layer 0.11/0.25, dairy 22/80).

## Stage verdict

The observation stage is exposed, reachable, state-derived and observable through alerts, but the per-herd ration readout omits an explicit next step (RF-04) and relies on species-agnostic defaults for its hunger/thirst tiers (RF-03). No runtime claim is made.
