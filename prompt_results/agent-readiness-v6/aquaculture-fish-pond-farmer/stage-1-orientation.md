# Stage 1 — Orientation

**Header:** seed not executed (intended `--seed 1`); ruleset `realism_v1`; opening scenario default `buildStartingState` (leased `home_place_40`, cash 10,000,000c, 10-machine fleet, one layer herd, no labour, no water); horizon 365 days / 1,460 ticks. **No runtime probe.** All claims below are `source-verified` unless marked otherwise.

## Public tool surface (exact registrations)

| Tool | Order | Domain | Phase | `readOnly` | Prerequisite | Provider-visible | Exported |
|---|---|---|---|---|---|---|---|
| `get_fish_pond_status` | 152.5 | `livestock` | `*` | inferred (`get_` prefix) | none | yes | yes |
| `get_observation` | 0 | `observe` | `*` | yes | none | yes | yes |
| `get_profit_levers` | — | `finance` | `*` | yes | none | yes | yes |
| `get_enterprise_status` | — | `markets` | `*` | inferred | none | yes | yes |
| `get_field_status` | 1.5 | `observe` | `*` | yes | none | yes | yes |

`TOOL_REGISTRY` has exactly one entry for each of the eight aquaculture tools (build 149, create harvest order 149.5, stock 150, harvest 151, sell 152, status 152.5, manage 152.6, preview 152.7). `providerVisibleTools()` and `exportToolSchemas()` include all eight; none is a placeholder. `availableToolsForState` admits all eight in morning, afternoon and evening; `get_fish_pond_status` and `advance_aquaculture_night` stay admitted at night (`phase: '*'`), the six actions do not.

## What orientation exposes

- `get_fish_pond_status` before construction returns `{ ponds: [], economics: { pondCapitalCentsPerAcre: 400000, fingerlingCostCents: 200, feedCentsPerFingerling: 100, growthDays: 120, lbPerFingerling: 1.5, centsPerLb: 500, source: 'catalog', maxFingerlingsPerAcre: 500, waterLPerAcreDay: 2000, seasonStartDay: 60, seasonEndDay: 330, gradeMultipliers: {A:1.1,B:1,C:0.85}, rationOptions, pondActions: ['care','aerate','treat','repair'], aerateCostCents: 800, treatCostCents: 1200, repairCentsPerPoint: 400 } }`. So the tool surface and published economics are discoverable before a pond exists.
- `get_observation` carries `ponds` only once `state.extendedSystems?.aquaculture !== undefined` (`observe-views.ts:8038`), so a pre-build agent learns the pond exists only through the status tool / field siting preview.
- `get_field_status` includes an `aquaculture` siting row via `aquacultureForField` (`w3-read-tools.ts:108`), showing `pondBuildable`, water demand, season days and metered source count.
- `get_profit_levers` includes an `id: 'pond'` lever (`profit-opportunities.ts:320`) with `tool: 'build_fish_pond'`, `requires: 'cash for pond capital'`.
- `get_enterprise_status` (`registry/diversification.ts:460`) reports diversified, energy, digester and apiary blocks **and has no aquaculture/pond row**. A fish-only agent reading the generic enterprise catalogue sees no pond information (finding F14-12).

## Exact evidence matrix

| Fact | Source symbol | Evidence |
|---|---|---|
| 8 aquaculture tool entries, one each | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` | source-verified |
| unique registration, no placeholders | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified (module introspection) |
| admission by phase; `*` at night | `src/farmbench/tools/registry.ts#availableToolsForState` | source-verified (module introspection) |
| provider schema export | `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified |
| generic argument fallback | `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | source-verified |
| pre-build status & economics | `src/farmbench/engine/animal-enterprises.ts#fishPondStatus` | source-verified |
| siting preview | `src/farmbench/tools/registry/w3-read-tools.ts#aquacultureForField` | source-verified |
| pond opportunity lever | `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES` | source-verified |
| domain activation on pond count | `src/farmbench/engine/active-domains.ts#activeDomains`, `#domainCapabilityMap` | source-verified |
| enterprise status omissions | `src/farmbench/tools/registry/diversification.ts` (`get_enterprise_status`) | source-verified |

## Module-level check (no session)

`availableToolsForState(buildStartingState(catalog), phase)` includes all eight tools for M/A/E and the two `*` tools at night; `activeDomains` is `['farm','livestock','machinery','storage']` (no `aquaculture` until a pond exists). `get_profit_levers`' availability predicate for `pond` is `state.fields.length > 0 && state.finance.cashCents > 0`, which is true on the opening **leased** field, while `build_fish_pond` will refuse `FIELD_NOT_OWNED`. Same for `aquacultureForField`'s `pondBuildable` (it never reads parcel tenure).

## Gate verdicts

- **Exposed:** yes — exactly one registry entry per tool, correct domains, provider-visible, exported.
- **Reachable:** yes in tool terms (no `aquaculture` prerequisite); discoverable before construction through the status tool and field siting preview.
- **Effective / Observable / Recoverable:** partial — the generic enterprise catalogue omits aquaculture (F14-12) and the pre-build availability signals over-claim reachability on a leased field (F14-10).
