# Capital and setup — greenhouse specialty crop farmer

**Verdict: Partially functional — Night owner citation drift only (GRH-02).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `build_protected_structure`, `manage_greenhouse enable/climate vent|heat|closed` (`crop-animal-expansion.ts`, `greenhouse.ts`) | schemas live | source-verified |
| Executed | `buildProtectedStructure:209`, `enableGreenhouseClimate:90`, `setGreenhouseClimate` | capital + NAV records | source-verified |
| Night | `advanceGreenhouseNight` (`labor-system.ts:698`); `advanceProtectedNight` (`automation.ts:636`) | both live, split owners (GRH-02) | source-verified |
| Effects | frost buffer `frostBufferC:92`, energy billing, humidity drift, condition recovery | live | source-verified |
| Duplicates | duplicate-install rejection | live | source-verified |

## Trace

Structure/climate capital, Night energy and frost/quality effects are live; the only gap is that the protected Night pass is owned by `runNightAutomations`, not the cited `createLaborSystem` (GRH-02, Low drift).

## How to fix

Consolidate Night passes under `runNightDomainPasses` or update the docs to name `runNightAutomations`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — GRH-02 remains open in current source. Current relevant symbols: `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`. Historical stage analysis above is retained; no runtime probe was run.
