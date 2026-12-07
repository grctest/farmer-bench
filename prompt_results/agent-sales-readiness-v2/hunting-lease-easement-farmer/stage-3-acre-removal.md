# Stage 3 — Acre removal

Does `croppingAcresForLandEnterprise` fully commit fields so agronomy skips crop development?

**Result: works for agronomy/zoned orders; a whole-field plant gap exists for partial enrollments.**

## Probe

- Command (not executed): `bun run farmbench -- --seed 42 --scenario standard --days 365`
- Fixed seed: 42. Ledger delta: not measured.

## Evidence matrix

| Claim | Source symbol | file:line | Evidence class |
| --- | --- | --- | --- |
| Croppable acres = field acres − enrolled acres | `croppingAcresForLandEnterprise` | src/farmbench/engine/land-enterprises.ts:39-44 |
| Agronomy scales work to the cropping share | `croppingLandShare` (agronomy) | src/farmbench/engine/agronomy.ts:1190-1196 | source-verified |
| Agronomy recognizes a fully-committed field | `cropFullyCommittedForField` | src/farmbench/engine/agronomy.ts:1199-1206 | source-verified |
| Zoned plant/harvest orders are size-gated against croppable acres | `rejectOversizedCroppingOrder` | src/farmbench/engine/zone-fanout.ts:40-61, 209, 288 | source-verified |
| Zone selection respects croppable acres | `zonesWithinCroppingAcres` | src/farmbench/engine/zone-fanout.ts:63-68 | source-verified |
| Whole-field planting gate checks only `enterpriseUse` | `createPlantingWorkOrder` | src/farmbench/tools/registry-work-order-planting.ts:594-604 | source-verified |

## Trace notes

For a fully committed field, `enterpriseUse` is set and both whole-field and zoned planting are blocked; agronomy also scales to the cropping share. For a **partial** enrollment, `enterpriseUse` is unset, and the whole-field plant path checks only `enterpriseUse`, so it can book a full-field planting over acres that are committed (the zoned path is correctly gated). See F67-2.
