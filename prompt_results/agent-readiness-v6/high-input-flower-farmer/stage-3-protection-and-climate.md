# Stage 3 — Protection and climate (high-input premium flower farmer)

**Stage verdict:** Partially functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `build_protected_structure` and `manage_greenhouse` `enable`/`climate` with `vent`/`heat`/`closed`; capital and NAV-bearing structures, `frostBufferC`, `advanceProtectedNight`, `advanceGreenhouseNight`, energy postings, humidity drift, and fault recovery.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries:63` (`build_protected_structure`); `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries:38` (`manage_greenhouse`) | source-verified | Registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | `action`/`mode` aliases admitted. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | Mode enum validated. |
| Handler | `src/farmbench/engine/protected-cultivation.ts#buildProtectedStructure:209`; `src/farmbench/engine/greenhouse-climate.ts#enableGreenhouseClimate:90`, `#setGreenhouseClimate:148` | source-verified | Install/climate actions. |
| Engine mutation | `src/farmbench/engine/protected-cultivation.ts#PROTECTED_STRUCTURES:15`, `#protectedYieldFactor:126`, `#frostBufferC:92`; `src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactor:196` | source-verified | Quality/frost/disease factors live. |
| Scheduler / Night caller | `src/farmbench/engine/protected-cultivation.ts#advanceProtectedNight:289`; `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight:313`; `src/farmbench/engine/labor-system.ts#runNightDomainPasses:678` | source-verified | Night energy posts; owner-only farms included. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertGreenhouseState:1006`, `#assertExpansionState:110` | source-verified | Protected field bounds. |
| Observation | `src/farmbench/engine/greenhouse-climate.ts#scoutGreenhouse:410`; `src/farmbench/engine/observe.ts#buildObservation:2280` | source-verified | Sticky counts/humidity visible. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry:141`; `src/farmbench/engine/scoring.ts#computeDetailedNav:1484` | source-verified | Capital and energy cash; NAV structures. |

## Positive path

Protection and climate are fully live for a planted catalog crop: `buildProtectedStructure:209` installs a NAV-bearing structure, `protectedYieldFactor:126` and `frostBufferC:92` raise quality and buffer frost, `setGreenhouseClimate:148` chooses vent/heat/closed, `advanceProtectedNight:289`/`advanceGreenhouseNight:313` post nightly energy and drift humidity through the shared night pass (`runNightDomainPasses:678`), and `greenhouseDiseaseFactor:196` reaches crop settlement through `agronomy.ts` (crops.md:89). Faults are bounded by `assertGreenhouseState:1006`.

## Negative / guard path

The flower persona cannot plant a crop under the structure (Stages 1–2), so `protectedYieldFactor`/`greenhouseDiseaseFactor` never reach a flower. There is no flower-specific microclimate profile — `PROTECTED_STRUCTURES:15` is generic — and no flower-grade uplift tied to the structure. Capital and nightly energy would post real cash with no flower revenue to offset them. This is a generic-path success, not evidence of a premium-flower loop.

## Findings

- **HF-01/HF-06:** no flower crop or premium-cut grade tied to the protected structure — see [findings-and-fixes.md](findings-and-fixes.md).
