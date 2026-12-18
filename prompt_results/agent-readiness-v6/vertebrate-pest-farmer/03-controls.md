# Stage 3 — Controls (discovery)

**Question:** can the agent discover species targets, crop coverage, cost and efficacy for exclusion, netting, repellent and rodent profiles before installation?

**Stage verdict:** **Fully functional** for discovery. The control catalogue and species profiles are published through `get_observation`, `get_wildlife_status` recommendations, and the install result; the numbers come from the single engine authority. No runtime probe was run.

## Evidence matrix

| Claim | Evidence class | Source symbol |
|---|---|---|
| Four control profiles with targets, cost/acre, efficacy, persistence and habituation | source-verified | `src/farmbench/engine/wildlife.ts#WILDLIFE_CONTROLS` (94–131) |
| Five species profiles with crops, seasonal windows and damage per animal-day | source-verified | `src/farmbench/engine/wildlife.ts#WILDLIFE_PROFILES` (32–83) |
| Catalogue helper is the single authority (adds `enablingTool`) | source-verified | `src/farmbench/engine/wildlife.ts#wildlifeControlCatalogue` (171–189) |
| `get_observation` publishes controls, species, caps, damage share and crop value at top level | source-verified | `src/farmbench/engine/observe.ts:629–656`, `3007–3029`, `4610–4618` |
| `get_wildlife_status` publishes per-control `treat`, threshold, preventable loss and net benefit | source-verified | `src/farmbench/tools/registry/wildlife.ts:226–251`; `src/farmbench/engine/wildlife.ts#wildlifeTreatmentDecision` (343–402) |
| Install result echoes the catalogue and the decision fields | source-verified | `src/farmbench/engine/wildlife.ts:748–763`; `src/farmbench/tools/registry/wildlife.ts:164–175` |
| Enabling tool `install_wildlife_control` is registered (valid enabling-tool reference) | source-verified | `src/farmbench/tools/registry/wildlife.ts:131–179`; `src/farmbench/engine/enabling-tool-integrity.ts#installRegisteredToolNames` |

## Complete trace

**Public tool / action and exact schema.** Discovery is via the read tools `get_observation` (observe domain, phase `'*'`) and `get_wildlife_status` (field_work, `'*'`, read-only). Neither requires a special discovery argument beyond `fieldId`/`field_id` on the status read. The install tool's own result also returns `targets` and the full catalogue.

**Registration and availability predicate.** Both catalogue publishers are unconditionally available; the catalogue is assembled from static engine constants, not state, so no prerequisite domain is needed.

**Handler.** `buildObservation` assembles `wildlife` from `Object.values(WILDLIFE_CONTROLS)` and `Object.values(WILDLIFE_PROFILES)`, including `economicThresholdForSpecies(profile.id)` for each species (observe.ts:641–651). The status handler maps `Object.entries(WILDLIFE_CONTROLS)` through `wildlifeTreatmentDecision` (registry/wildlife.ts:231–249).

**Engine mutation.** None — pure reads over `WILDLIFE_CONTROLS` / `WILDLIFE_PROFILES`.

**Scheduler / Night caller.** None.

**Persisted state and invariants.** None; constants are code, not state. `MAX_WILDLIFE_CONTROLS_PER_FIELD` and `MAX_WILDLIFE_DAMAGE_SHARE` are also published (observe.ts:652–653) and enforced in `invariants-extra.ts:566–595`.

**Observation / alert.** The catalogue carries `enablingTool: 'install_wildlife_control'`, validated at build time by `validateRegisteredToolReference` (observe.ts:4612–4617), so a text-only agent can move from discovery to action.

**Ledger / NAV settlement.** None for discovery.

**Exact source symbol summary.** `src/farmbench/engine/wildlife.ts#WILDLIFE_CONTROLS`, `#WILDLIFE_PROFILES`, `#wildlifeControlCatalogue`, `#wildlifeTreatmentDecision`, `#economicThresholdForSpecies`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/tools/registry/wildlife.ts#get_wildlife_status`.

## Gate assessment

- **Exposed / Reachable / Executed / Effective:** pass. All four control families and five species, their crop coverage, cost, efficacy and targets are discoverable from one read, sourced from the same authority the installer uses.
- **Observable and recoverable:** pass for discovery; enabling tool is published.
- **Settled and durable / Repeatable and economical:** not applicable to read-only discovery.
