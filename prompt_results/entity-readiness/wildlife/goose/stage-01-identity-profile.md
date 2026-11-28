# Stage 1: Identity and profile

## Auditor stance

Seed `farmbench-audit-049-goose` (analysis only), ruleset `standard`, planted host field, 365 days / M-A-E-N. **Stage verdict: Partially functional (WLD-goose-07 Low window drift; WLD-goose-01 Medium cap; WLD-goose-06 Low cap wording).** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| `goose` profile | `WILDLIFE_PROFILES.goose` (`wildlife.ts:38-47`) | source-verified | Geese, crops corn/soybean/wheat, peak 120, spread 90, window **0–150**, damage 0.03 — prompt's "active days 0–45" is stale |
| Damage cap | `MAX_WILDLIFE_DAMAGE_SHARE` (`wildlife.ts:147`) | source-verified | 0.18, not prompt's 0.4 |
| Crop value | `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE` (`:150`) | source-verified | 100,000c/acre matches prompt |
| Observation caps | 12 (`:135`), 30 days (`:141`), 4 controls (`:132`) | source-verified | module constants + state age filters, not state-derived |
| Controls targeting goose | `WILDLIFE_CONTROLS` (`:99-116`) | source-verified | bird_netting 3400c/ac, eff 0.70, 120 d, hab 0.0005; repellent 900c/ac, eff 0.38, 30 d, hab 0.009 |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | `wildlifeToolEntries` (`tools/registry/wildlife.ts:24`) declares exactly `scout_wildlife` (91.1), `install_wildlife_control` (91.2), `get_wildlife_status` (91.3 phase `*`); unique names asserted (`tools/registry.ts:635-644`); providerVisibleTools hides no placeholders here. |
| Reachable | `availableToolsForState` (`tools/registry.ts:714`); no availability/prerequisite gates on these tools; aliases `noiseMultiplier`/`noise_multiplier` (`input-schema-fallbacks.ts:95-96`); `normalizeToolArgKeys` (`registry-types.ts:325`). Real gates: cash and valid field. |
| Executed | Dispatcher `invokeTool` (`dispatcher.ts:835`) → `invokeToolCore` (`:918`) → `validateToolArgs` (`tool-validation.ts:39`) → inline handlers (`tools/registry/wildlife.ts:34,110,150`). |
| Effective | Scout writes observations + posts fee; install writes controls + posts cost; damage flows `wildlifeFieldFactor` (`wildlife.ts:430`) → `fieldPestQuality` (`agronomy.ts:571,590,1171`) → `pestQuality` (`:1516`). |
| Observable/recoverable | Status tool publishes pressure/age/staleness/controls; `wildlifeAlerts` (`wildlife.ts:710-758`) names species, pressure and enabling tool; specific rejection codes. |
| Settled/durable | Ledger-derived cash; `field.wildlife` persisted (`field-state.ts:223,361`); `runTick` (`tick.ts:80`) has no wildlife clearing; runtime survival not probed. |
| Repeatable/economical | Stream-addressed pressure (`:203-222`) and day-based efficacy decay (`:262-281`); no fixed-seed run. |

## Stage-specific trace

`WILDLIFE_PROFILES.goose` at `wildlife.ts:38-47`; `WILDLIFE_IDS` (`:84-86`) fixes draw order; `isWildlifeId` (`:153`) validates observation keys. `wildlifeVulnerableOnDay` (`:412-424`) requires a planted stand and uses the profile window verbatim, so goose damage can apply through day 150 — not day 45 as the prompt states.

## Stage findings and fixes

WLD-goose-07 (Low), WLD-goose-01 (Medium), WLD-goose-06 (Low). Full fixes in `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: a planted wheat field at day 120 yields the seeded goose pressure inside window 0–150.
- Negative: day 151 or a non-host field returns factor 1 and all-zero observation.
- Probe status: **not run**.
