# Stage 2 — Zone commit and rollback (field zones)

**Verdict: Fully functional** [source-verified].

`define_management_zones` (name constant `DEFINE_MANAGEMENT_ZONES` at `tools/registry/advanced-systems.ts:2398`, registered at `:2661`, order 115.5, domain `management_zones`, action `define_zones`, phase `*`) is the single public writer. It accepts exactly one of `plan` (maxItems 6, minItems 1, ids `^Z-[0-9]{2}$`, acres > 0, slope 0–100, drainage enum, yield 0–200) or `samples` (P/K/pH required, OM optional) plus `maxZones`. `parseZoneDefinitions` (`:2441-2647`) validates integer acre-thousandths against `field.acres + ZONE_ACRES_TOLERANCE`, deterministic ids `Z-01..Z-06`, catalog-known crop ids, and refuses with specific codes `VALIDATION_ERROR`, `INVALID_ACRES`, `UNKNOWN_CROP`. On any failure it returns `{state, code, data:{reason, enablingTool:'define_management_zones'}}` — the original, unchanged state (`:2650-2656`, `:2723-2749`). `createFieldZones` throws before building the next state; the handler catches the throw and returns the original state, so a failed commit is non-destructive.

## Evidence matrix

| Claim | Source symbol | Live caller / gate | Evidence class |
|---|---|---|---|
| Bounded plan/sample → zones | `field-zones.ts#buildFieldZonesFromSamples` (`:315-364`), `#buildFieldZonesFromPlan` (`:382-400`) | `createFieldZones` (`:481-491`); quantile splitter `soil-variable-rate.ts#buildManagementZones` reused | source-verified |
| Atomic writer for all three zone fields | `field-zones.ts#createFieldZones` (`:463-525`) | `advanced-systems.ts:2743`; `facade.ts:379` (also runs `assertStateInvariants`, `assertNoCatalogReferences`, `assertDomainCapabilities`) | source-verified |
| Reader disagreement guard | `field-zones.ts#describeFieldZones` check at `:493-501` | throws `zone commit reader disagreed` before any state is returned | source-verified |
| Invalid count / potential / acres refused | `advanced-systems.ts#parseZoneDefinitions` (`:2441-2647`) | `zoneCount 1..6` (`:2473`), yield 0..200 (`:2543-2555`), thousandth-sum `INVALID_ACRES` (`:2569-2575`) | source-verified |
| Non-destructive failure | `advanced-systems.ts#zoneDefinitionRefusal` (`:2650`), handler `catch` (`:2744-2749`) | returns `state` unchanged; dispatcher `invokeToolInternal` witnesses pre/post hash (`dispatcher.ts:973-994`) | source-verified |
| Idempotency | `dispatcher.ts#invokeTool` (`:944-966`), `idempotencyKey` cache at `:1039-1043` | duplicate same-name/same-args/same-callId returns cached envelope; call-id conflict refused (`:1017-1037`) | source-verified |

## Complete trace

- **Public tool + schema.** `define_management_zones`: closed `inputSchema` at `advanced-systems.ts:2667-2717` with `fieldId` (minLength 1) / `field_id` alias, `plan`, `samples`, `maxZones`. `plan` and `samples` items set `additionalProperties:false`; `required:['fieldId']`. Alias expansion and `validationInputSchema` applied by `TOOL_REGISTRY` (`registry.ts:856-874`).
- **Registration + availability.** `advancedSystemsToolEntries` (`:3092`) → `orderedTools` (`registry.ts:207`) → `TOOL_REGISTRY` (`:844`) → `providerVisibleTools` (`:968`) / `availableToolsForState` (`:1054`). Phase `*` means available in morning/afternoon/evening/interactive phases; no cash, inventory or certification gate; dispatcher night non-interactive guard (`dispatcher.ts:1242-1262`) still applies.
- **Handler.** `defineManagementZonesTool.invoke` (`:2718-2762`): field exists → `parseZoneDefinitions` → `createFieldZones` → `describeFieldZones` → response `{fieldId, zoneCount, headlandAcres, zones}`.
- **Engine mutation.** `createFieldZones` writes `zones`, `zoneSoils` (copies of `field.soil`), `zoneHistories` (seeded from `withFieldZoneHistories`) in one immutably returned `FarmState`. Builders clamp yield to 0–200 (`:342-356`) and correct last-zone acres so sum ≤ field (`:336-341`).
- **Scheduler/Night caller.** None at commit time; subsequent agronomy/zone-commit passes consume the committed zones. `facade.ts:379-385` re-validates invariants on the public write.
- **Persisted state + invariants.** `FieldState.zones/zoneSoils/zoneHistories`; `assertStateInvariants` on every state-changing tool (`dispatcher.ts:1618-1639`) → `assertRealismContracts` bounds; `assertHistoryAndGradedLots` caps each zone series at 4 (`invariants-extra.ts:2349-2375`).
- **Observation/alert.** Response echoes zone rows; `get_field_status`/`get_management_zones` are the follow-up reads; failures name `enablingTool: define_management_zones`.
- **Ledger/NAV.** No cash posting on commit; NAV only changes when zone stands are valued (stage 11).
- **Exact source symbol set.** `advanced-systems.ts:2398,2441-2647,2650-2763,3092`; `field-zones.ts:315-400,463-525`; `facade.ts:367-385`; `dispatcher.ts:944-994,1039-1043,1618-1639`.

**Finding relevant here:** ZONE-B (Medium) — `createFieldZones` computes `mirrored = withFieldZoneHistories(...)` but returns `{...candidate, zones, zoneHistories, zoneSoils}`, discarding `mirrored.fieldHistory`; a re-plan of an already-zoned field can leave `fieldHistory` stale relative to the rebuilt `zoneHistories`. See `findings-and-fixes.md`.
