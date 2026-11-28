# Stage 1: Identity and profile

## Auditor stance

Seed `farmbench-audit-049-vole` (analysis only), ruleset `standard`, planted host field, 365 days / M-A-E-N. **Stage verdict: Partially functional (WLD-vole-01 cap Medium, WLD-vole-06 wording Low).** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| `vole` profile | `WILDLIFE_PROFILES.vole` (`wildlife.ts:58-67`) | source-verified | Voles, crops alfalfa/corn/soybean, peak 30, spread 120, window 0–365, damage 0.05 — matches prompt |
| Damage cap | `MAX_WILDLIFE_DAMAGE_SHARE` (`:147`) | source-verified | 0.18, not prompt's 0.4 |
| Crop value | `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE` (`:150`) | source-verified | 100,000c/acre matches prompt |
| Observation caps | 12 (`:135`), 30 days (`:141`), 4 controls (`:132`) | source-verified | module constants + state age filters, not state-derived |
| Controls targeting vole | `WILDLIFE_CONTROLS` (`:117-125`) | source-verified | rodent_control only: 1400c/ac, eff 0.62, 60 d, hab 0.002 |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | `wildlifeToolEntries` (`tools/registry/wildlife.ts:24`) declares exactly `scout_wildlife` (91.1), `install_wildlife_control` (91.2), `get_wildlife_status` (91.3 phase `*`); unique names asserted (`tools/registry.ts:635-644`). |
| Reachable | `availableToolsForState` (`tools/registry.ts:714`); no gates on these tools; aliases (`input-schema-fallbacks.ts:95-96`), `normalizeToolArgKeys` (`registry-types.ts:325`). Real gates cash + field. |
| Executed | Dispatcher `invokeTool` (`dispatcher.ts:835`) → `invokeToolCore` (`:918`) → `validateToolArgs` (`tool-validation.ts:39`) → inline handlers (`tools/registry/wildlife.ts:34,110,150`). |
| Effective | Scout writes observations + fee; install writes controls + cost; damage `wildlifeFieldFactor` (`wildlife.ts:430`) → `fieldPestQuality` (`agronomy.ts:571,590,1171`) → `pestQuality` (`:1516`). |
| Observable/recoverable | Status publishes pressure/age/staleness/controls; `wildlifeAlerts` (`wildlife.ts:710-758`) names species and enabling tool. |
| Settled/durable | Ledger-derived cash; `field.wildlife` persisted (`field-state.ts:223,361`); `runTick` (`tick.ts:80`) no wildlife clearing; runtime survival not probed. |
| Repeatable/economical | Deterministic pressure (`:203-222`), day-based decay (`:262-281`); no fixed-seed run. |

## Stage-specific trace

`WILDLIFE_PROFILES.vole` at `wildlife.ts:58-67`; `WILDLIFE_IDS` (`:84-86`) fixes draw order; `isWildlifeId` (`:153`) validates observation keys. The 0–365 window matches the prompt, but note that `wildlifePressure` still returns 0 outside the spread (day >150), so "0–365 active" overstates the days on which the seasonal curve is nonzero.

## Stage findings and fixes

WLD-vole-01 (Medium), WLD-vole-06 (Low). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: planted alfalfa field at day 30 yields seeded vole pressure inside window 0–365.
- Negative: day 160 or non-host field → factor 1 and all-zero observation.
- Probe status: **not run**.
