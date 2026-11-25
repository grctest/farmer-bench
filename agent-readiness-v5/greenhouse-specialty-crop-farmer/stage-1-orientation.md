# Stage 1 — Orientation

## Intent and design references

`prompts/07-greenhouse-specialty-crop-farmer.md` §3.1 requires `get_protected_structure_status`, `manage_greenhouse status`, `get_field_status`, climate history and observations that let an agent discover the protected enterprise. Relevant design sections are `lat.md/crops#Greenhouse climate and IPM`, `lat.md/tools#Observations`, `lat.md/tool-catalog#Observation and memory`, and `lat.md/weather#Climate regimes`.

## Public schemas, registration and dispatcher route

- `get_protected_structure_status` is registered in `src/farmbench/tools/registry/crop-animal-expansion.ts:172-189` with `phase: '*'`; its `get_` name makes it read-only at the dispatcher boundary (`src/farmbench/runner/dispatcher.ts:966`, `:1014-1034`).
- `get_postharvest_status` is registered immediately before it (`crop-animal-expansion.ts:121-139`).
- `manage_greenhouse` is registered once in `src/farmbench/tools/registry/greenhouse.ts:28-155`, `phase: 'M/A/E'`. Its `status` action returns current mode, setpoint, humidity, degree-hours, sticky count, beneficial count and disease factor (`:116-147`).
- `get_field_status` is registered in `src/farmbench/tools/registry/observability.ts:181-375`; `get_observation` is in `src/farmbench/tools/registry/observe.ts:255` and projects `buildObservation`.
- `get_climate` is registered in `src/farmbench/tools/registry/advanced-systems.ts:1667-1697`; it reports the global multi-year climate regime, not greenhouse climate history.
- The eight protected tools are promoted into the text prompt's visible-name slice by `EXPANSION_TOOL_NAMES` in `src/farmbench/providers/prompt.ts:181-214`. Protected levers are published by `src/farmbench/engine/profit-opportunities.ts:77-94`.

All named tools are exposed. There is no duplicate registration or missing dispatcher route for the headline tools.

## What the agent can actually learn

**Works — source-verified.**

- `get_protected_structure_status` returns installed structure records plus all `PROTECTED_STRUCTURES` profiles (`crop-animal-expansion.ts:180-187`).
- `manage_greenhouse status` returns current climate and transplant alerts for climate-enabled fields (`greenhouse.ts:120-146`).
- `buildObservation` includes compact `protected`, `postharvest` and `transplants` views (`src/farmbench/engine/observe.ts:1063-1074`, `:1385-1387`). Their builders are in `src/farmbench/engine/observe-views.ts:2026-2059`.
- Greenhouse humidity and overdue-scout alerts are merged into `allAlerts` (`observe-views.ts:1756-1793`) through `greenhouseAlerts` (`src/farmbench/engine/greenhouse-climate.ts:262-300`).
- `get_field_status` exposes soil, water, crop stage, REI, establishment, weather stress and harvest-moisture information (`observability.ts:249-361`).

**Broken or incomplete — source-verified.**

1. **Protected details are absent from the main field readers.** `FieldObservation` has no `protectedStructure`, `greenhouseClimate` or transplant-bonus field (`src/farmbench/engine/observe.ts:123-192`), and `get_field_status` does not project those keys (`observability.ts:249-361`). An agent must already know to call two separate tools.
2. **The compact protected view is only a count and field-id list.** It omits structure kind, covered acres, installed date, energy rate, climate mode and remaining line capacity (`observe-views.ts:2026-2059`).
3. **There is no greenhouse climate history.** `get_climate.history` is `state.climate.history` (`advanced-systems.ts:1689-1693`), while greenhouse state carries only current humidity/degree-hours and last scout (`src/farmbench/engine/state/field-state.ts:43-53`).
4. **Generated schemas do not describe the protected contracts precisely.** These tools are absent from `REQUIRED_TOOL_ARGS` (`src/farmbench/tools/registry.ts:255-310`), so required arguments are not enforced. `toolArgSchema` has no enum/required mapping for `mode`, `cells`, `setpointC`, `kind`, `structureKind` or `lineKind` (`src/farmbench/tools/input-schema-fallbacks.ts:700-818`). Native callers see broad optional properties rather than the handler contract.
5. **Postharvest status does not report remaining per-line capacity.** It returns raw `processedKg` and profiles (`crop-animal-expansion.ts:129-137`), forcing the agent to reconstruct remaining capacity.

## Night and invariant relevance

Orientation reads are non-mutating. `manage_greenhouse status` is a mutation-class tool because the entry is not marked read-only, so it is unavailable in reflection and at Night; `get_observation` remains the Night read. Greenhouse state is validated by `assertGreenhouseState` (`src/farmbench/engine/state/invariants-extra.ts:848-874`), but that validator does not require a corresponding protected structure or validate scout dates/sticky-count integrality.

## Economics and 365-day relevance

Orientation does not itself settle cash, but missing footprint, climate-history and capacity data prevents a competent agent from proving that a structure or line will pay back. The current generic reference artifact is not a protected-pure season; see Stage 6 and `verification.md`.

## Exact fixes

- **V5-G16:** add `protectedStructure`, `greenhouseClimate`, `transplantBonusPct`, structure kind/covered acres/energy profile, bounded greenhouse history and per-line remaining capacity to `FieldObservation`, `get_field_status` and `Observation`. Add `manage_greenhouse status` as an explicitly read-only action or split it into a `get_greenhouse_status` entry.
- **V5-G16:** replace generated protected-tool schemas with hand-written closed schemas in `registry/greenhouse.ts` and `registry/crop-animal-expansion.ts`: require `action`, `fieldId`, `mode`, `setpointC`, `cropId`, `cells`, `batchId`, `lotId`, `lineId`, `structureKind`/`lineKind`; enum the published modes, crops, structures and lines.
- **V5-G12:** expose a coarse sticky-card pressure band or treatment advice, not exact degree-hours that algebraically reveal the pressure proxy.

## Stage verdict

**Partially functional.** Headline status tools and prompt discovery work, but orientation is fragmented and lacks the decision-critical detail needed to plan a profitable protected year.
