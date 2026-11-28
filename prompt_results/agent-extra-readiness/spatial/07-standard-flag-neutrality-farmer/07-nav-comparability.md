# Stage 7 — NAV comparability

Equal NAV is no longer masking a hash drift in the seeded standard comparison, but there is still no physics-only digest. `[SOURCE][RUNTIME]`

## Source

`src/farmbench/engine/scoring.ts#scoreFarmRun:968-1014` prices inventory, land, standing crops and cash from `FarmState`; it does not read `state.runConfig`. `src/farmbench/engine/facade.ts#stateHash:398-399` hashes the whole state including `runConfig` and notices. `lat.md/design-decisions.md#Comparability contracts` enforces canonical system sets but says nothing about a hash that ignores provenance. `[SOURCE]`

## Probe [RUNTIME]

All three standard variants in the seed-1 probe share the same opening `stateHash` after the fix; the earlier `terminal.total = 35181000` NAV equality is therefore no longer divergent evidence. No run was priced with a non-canonical provenance-only change because current `createRun` cannot produce one without changing physics.

## Verdict

PARTIAL (F2) — add `physicsHash` to make "equal NAV hides drift" impossible to assert without evidence, and require both digests in the validity bundle.
