# Stage 3 — Protection and climate — high-input flower farmer

Verdict: **Partially functional**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `build_protected_structure`, `manage_greenhouse` enable/climate | `engine/protected-cultivation.ts#buildProtectedStructure`, `engine/greenhouse-climate.ts#enableGreenhouseClimate`, `tools/registry/greenhouse.ts#greenhouseToolEntries` | generic structure/climate tools live | source-verified |
| Effective | structure yield | `engine/protected-cultivation.ts#protectedYieldFactor`, `#advanceProtectedNight`, `frostBufferC` | structure affects yield and NAV-bearing records | source-verified |
| Effective | climate disease | `engine/greenhouse-climate.ts#advanceGreenhouseNight`, `#greenhouseDiseaseFactor` | vent/heat/closed nightly posts energy and humidity drift | source-verified |
| Settled | NAV | `engine/state/invariants-extra.ts#assertGreenhouseState`, `#assertExpansionState` | structure invariants present | source-verified |

## Trace

- **Exposed / reachable:** structure and climate tools are single-registered, capital/NAV-bearing.
- **Executed / effective:** Night passes post energy and update humidity/disease; paid climate changes crop state.
- **Observable / recoverable:** fault recovery generic; no runtime replay.
- **Settled:** structure value enters NAV; no flower-specific structure line.

## Gaps

- AUD-02 (Medium): greenhouse heat does not feed a flower-specific flowering-heat rule.

## Verdict rationale

Protected cultivation is live; flower-specific heat response is the missing link for the premium climate claim.
