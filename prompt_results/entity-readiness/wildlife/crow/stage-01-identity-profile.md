# Stage 1: Identity and profile

## Auditor stance

Seed `farmbench-audit-049-crow` (analysis only), ruleset `standard`, planted host field, 365 days / M-A-E-N. **Stage verdict: Partially functional (WLD-crow-07 window drift Low, WLD-crow-01 cap Medium, WLD-crow-06 wording Low).** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| `crow` profile | `WILDLIFE_PROFILES.crow` (`wildlife.ts:48-57`) | source-verified | Crows, crops corn/soybean/sunflower, peak 200, spread 100, window **40–260**, damage 0.025 — prompt's "40–140" is stale |
| Damage cap | `MAX_WILDLIFE_DAMAGE_SHARE` (`:147`) | source-verified | 0.18, not prompt's 0.4 |
| Crop value | `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE` (`:150`) | source-verified | 100,000c/acre matches prompt |
| Observation caps | 12 (`:135`), 30 days (`:141`), 4 controls (`:132`) | source-verified | module constants + state age filters |
| Controls targeting crow | `WILDLIFE_CONTROLS` (`:99-107`) | source-verified | bird_netting only: 3400c/ac, eff 0.70, 120 d, hab 0.0005 |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | `wildlifeToolEntries` (`tools/registry/wildlife.ts:24`) declares exactly `scout_wildlife` (91.1), `install_wildlife_control` (91.2), `get_wildlife_status` (91.3 phase `*`); unique names asserted (`tools/registry.ts:635-644`). |
| Reachable | `availableToolsForState` (`tools/registry.ts:714`); no gates on these tools; aliases (`input-schema-fallbacks.ts:95-96`), `normalizeToolArgKeys` (`registry-types.ts:325`); real gates cash + field. |
| Executed | Dispatcher `invokeTool` (`dispatcher.ts:835`) → `invokeToolCore` (`:918`) → `validateToolArgs` (`tool-validation.ts:39`) → inline handlers (`tools/registry/wildlife.ts:34,110,150`). |
| Effective | Scout writes observations + fee; install writes controls + cost; damage `wildlifeFieldFactor` (`wildlife.ts:430`) → `fieldPestQuality` (`agronomy.ts:571,590,1171`) → `pestQuality` (`:1516`). |
| Observable/recoverable | Status publishes pressure/age/staleness/controls; `wildlifeAlerts` (`wildlife.ts:710-758`) names species and enabling tool. |
| Settled/durable | Ledger-derived cash; `field.wildlife` persisted (`field-state.ts:223,361`); `runTick` (`tick.ts:80`) no wildlife clearing; runtime survival not probed. |
| Repeatable/economical | Deterministic pressure (`:203-222`), day-based decay (`:262-281`); no fixed-seed run. |

## Stage-specific trace

`WILDLIFE_PROFILES.crow` at `wildlife.ts:48-57`; `WILDLIFE_IDS` (`:84-86`) fixes draw order; `isWildlifeId` (`:153`) validates observation keys. `wildlifeVulnerableOnDay` (`:412-424`) requires a planted stand and applies the 40–260 window verbatim, so crow damage applies through day 260 — not day 140 as the prompt states.

## Stage findings and fixes

WLD-crow-07 (Low), WLD-crow-01 (Medium), WLD-crow-06 (Low). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: planted corn field at day 200 yields seeded crow pressure inside window 40–260.
- Negative: day 300 or non-host field → factor 1 and all-zero observation.
- Probe status: **not run**.
