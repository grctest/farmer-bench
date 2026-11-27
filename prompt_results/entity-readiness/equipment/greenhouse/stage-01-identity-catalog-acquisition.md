# Stage 1 — Identity, catalog and acquisition

**Stage verdict: Partially functional.** The greenhouse is correctly a field seam on `field.greenhouseClimate`, not a structure asset; `enableGreenhouseClimate` is reachable and writes persisted state, and `manage_greenhouse` is registered exactly once with no shadow buyable-machine registration. But there is no way to clear the seam, and selling a protected structure leaves all three field/asset representations live (GH-01).

Evidence class for every row: **source-verified** unless noted.

## Evidence matrix

| Claim / mechanism | Exact symbol | Evidence | Gate |
|---|---|---|---|
| Seam carried on a field, not a machine asset | `engine/state/field-state.ts#FieldState.greenhouseClimate` (`:47-57`) | source-verified | Exposed |
| Distinct protected structure assets | `engine/protected-cultivation.ts#PROTECTED_STRUCTURES` (`:15`), `#buildProtectedStructure` (`:144`) writes `state.structures` (`:201`) and `extendedSystems.protectedStructures` (`:212`) | source-verified | Exposed |
| Single `manage_greenhouse` registration | `tools/registry/greenhouse.ts#greenhouseToolEntries` (`:29`); spread at `tools/registry.ts:118`; duplicate-name guard `:432-441` | source-verified | Exposed |
| No shadow buyable-machine seam | `build_protected_structure` is a distinct structure tool (`tools/registry/crop-animal-expansion.ts:142`); `buy_machine` does not mint a greenhouse | source-verified | Exposed |
| Provider-visible schema | `tools/registry.ts#providerVisibleTools` (`:520`), `#exportToolSchemas` (`:586`); fallback keys for `manage_greenhouse`: `action, beneficial, beneficialId, beneficial_id, fieldId, field_id, humidityPct, mode, setpointC, targetHumidityPct` (`input-schema-fallbacks.json`) | source-verified | Exposed |
| Enable is the reachable instantiation path | `engine/greenhouse-climate.ts#enableGreenhouseClimate` (`:62`), handler `tools/registry/greenhouse.ts:49-55` | source-verified | Reachable, Executed |
| Prerequisite: a protected structure | `greenhouse-climate.ts:69` returns `PREREQUISITE` when `field.protectedStructure === undefined` | source-verified | Reachable |
| Duplicate enable cannot mint a second seam | `greenhouse-climate.ts:72-74` returns `ALREADY_CONTAINED` | source-verified | Settled |
| Distinct structure IDs | `protected-cultivation.ts:166` uses length-based `PROTECTED-year-index` | source-verified | Settled (gap GH-08) |
| No disable/clear path | switch at `greenhouse.ts:48` has only enable/climate/scout/beneficials/status | source-verified | Observable (GH-01) |
| Sold structure leaves seams live | `tools/registry/structures.ts:164` removes only `state.structures` | source-verified | Settled (GH-01) |

## Full trace

- **Public tool/action + exact schema:** `manage_greenhouse` (`tools/registry/greenhouse.ts:33`), domain `field_work`, phase `M/A/E`, action `enable` with `fieldId | field_id`. Provider-facing input schema is the generated closed fallback (`registry.ts:243-256`, `:392-427`) admitting the keys above with `additionalProperties: false`; `verb` alias accepted by the handler (`:45`) is absent from the schema (GH-11).
- **Registration / availability predicate:** `TOOL_REGISTRY` built at `registry.ts:380`, entry spread at `:118`, uniqueness asserted at `:432-441`, names installed for enabling validation at `:444`. `availableToolsForState` (`:498`) filters by phase via `isToolAvailableInPhase` (`registry-types.ts:118-126`); the entry has no `available`/`prerequisite`, so it is callable in morning/afternoon/evening. `invokeTool` re-checks availability at `runner/dispatcher.ts:1106`.
- **Handler:** `greenhouse.ts:49-55` reads `fieldId` via `stringArgAny`, calls `enableGreenhouseClimate(state, fieldId, state.clock)`, returns `OK` or the engine code.
- **Engine mutation:** `enableGreenhouseClimate` (`greenhouse-climate.ts:62-90`) writes via private `withClimate` (`:48-59`) a full seam: mode `closed`, setpointC 18, humidityPct 70, targetHumidityPct 70, degreeHours 0, stickyCount 0, scout timestamps, beneficialReleases 0; `costCents: 0`.
- **Scheduler/Night caller:** not applicable to enable itself; the created seam is consumed nightly by `advanceGreenhouseNight` (`labor-system.ts:602`) and reads structure energy via `advanceProtectedNight` (`automation.ts:560`).
- **Persisted state + invariants:** `FieldState.greenhouseClimate` (`field-state.ts:47-57`); validated by `engine/state/invariants-extra.ts#assertGreenhouseState` (`:849-876`, bounds at `:861-874`) called from invariant hub (`invariants.ts:138`) and every tick (`tick.ts:103`). No invariant requires an owning structure or cross-checks `state.structures` ↔ `extendedSystems.protectedStructures` (GH-01, GH-08).
- **Observation/alert:** `buildObservation` field row (`observe-views.ts:1412-1420`); `manage_greenhouse status` list (`greenhouse.ts:118-155`); greenhouse profit opportunity requires an existing seam (`profit-opportunities.ts:413-416`) — a bare structure never sees the enabling tool (GH-06).
- **Ledger/NAV settlement:** enable posts no ledger entry (`greenhouse-climate.ts:88` cost 0). Structure build posts `equipment/cash` once (`protected-cultivation.ts:172-180`) and adds a NAV-bearing `state.structures` entry (`:201-211`) counted by `scoreFarmRun` (`scoring.ts:465`). Sale removes that NAV entry (`structures.ts:164`) without clearing the field seams (GH-01).

## Seven gates

Exposed **pass** (single entry, provider-visible; schema alias drift GH-11). Reachable **pass** (structure prerequisite; M/A/E). Executed **pass** (dispatcher validation then real mutation). Effective **pass** (persisted seam exists). Observable/recoverable **partial** (status works; no disable and no bare-structure enabling opportunity). Settled/durable **partial** (enable durable; disposal inconsistent). Repeatable **partial** (second enable safely rejected; sale then rebuild risks id collision GH-08).

Top finding for this stage: **GH-01 (Critical)**; secondary **GH-08 (Medium)**, **GH-11 (Low)**.
