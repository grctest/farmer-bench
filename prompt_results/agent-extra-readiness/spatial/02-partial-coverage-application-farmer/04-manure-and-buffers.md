# Manure and buffers

## Scope

Drive `applyManureToZones`; does `bufferMaskBlocked` keep setbacks from being spread even when the
pass is partial?

## What works

- **The zone kernel is local and partial-aware.** `applyManureToZones`
  (`spatial-nutrients-spray-health.ts:1016`) applies `calculateManureNutrients` +
  `applyNutrientFlux` only to `targetZoneIds`, and `coverageCappedRate(manureKg, workedFraction)`
  halves the effective mass at `workedFraction: 0.5`. Probe 4:

  | Case | Z-01 N | Z-02 N | ratePerAcre |
  |---|---|---|---|
  | `workedFraction: 1`, 20,000 kg on Z-01 | 98.0 | 95.0 | 1000 kg/ac |
  | `workedFraction: 0.5` | 96.5 | 95.0 | 500 kg/ac |

- **Setbacks are priced via `manureSetbackCheck` (not `bufferMaskBlocked`).** The tool/handler uses
  `manureSetbackCheck` from `engine/manure-application.ts`; a breach returns `setbackBreach: true` and
  multiplies efficacy (probe 4: `efficacyFactor: 0.35`), and the live tool adds runoff violations and
  warnings. This is a real settlement path, just **soft** ("free will with fines").
- **The published mask helper is correct.** `bufferMaskBlocked(20, 30) === true`,
  `bufferMaskBlocked(50, 30) === false`, `bufferMaskBlocked(undefined, 30) === false` (probe 4).

## What is broken or missing

- **`bufferMaskBlocked` is dead.** A grep over `src/farmbench` finds only its declaration
  (`spatial-nutrients-spray-health.ts:1004`) and a unit test; there is no live caller. Setbacks are
  never a hard per-cell mask on a pass; the live path only reduces efficacy after the fact. A
  partial pass is not blocked inline.
- **`applyManureToZones` has no tool-reachable caller.** Its only call site is
  `applyPenManureZoneSpread` (`crop-zone-commit.ts:231`), reached only from the
  `case 'manure_soil'` branch (`crop-zone-commit.ts:1742`). No code in `src/` produces
  `effectData.kind === 'manure_soil'` (grep finds only the reader and random test fixtures), and
  `penManureZoneSpread` has no other caller. So the zone-aware manure kernel is not on the public
  tool surface.
- **The public `apply_manure` tool bypasses zones and the grid.** `applyManure`
  (`tools/registry/manure.ts:216`) mutates only `field.soil`
  (`fields[fieldIndex] = {..., soil: applyNutrients(field.soil, scaled.soilApplication)}`). On seed 1's
  zoned field it leaves `zoneSoils['Z-01']`/`zoneSoils['Z-02']` untouched (probe 4: field ΔN 0.74,
  Z-01 ΔN 0, Z-02 ΔN 0), writes no `zoneApplicationLogs`, and queues no grid delta. Per-zone agronomy
  (`agronomy.ts:2210`) and the grid mirror (`grid-tick.ts#zoneSoilRowsForField`) read `zoneSoils`, so
  the public tool's manure does not reach the crop or the raster at all.
- **`zoneId` is silently accepted and ignored** by `apply_manure` (probe 4
  `zoomedAccepted: "OK"`): an agent asking to spread on half the field gets a success with no local
  effect.
- **No hard gate**: a setback breach still applies (at reduced efficacy) rather than blocking the
  spread, so `bufferMaskBlocked` intent ("keep setbacks from being spread") is not met.

## Evidence

- `runtime-probed`: `probes/probe-04-manure-and-buffers.seed1.ts` / `.out`
- `source-verified`: `src/farmbench/engine/spatial-nutrients-spray-health.ts#applyManureToZones`,
  `#bufferMaskBlocked`, `#coverageCappedRate`; `src/farmbench/engine/crop-zone-commit.ts#applyPenManureZoneSpread`,
  `#applyZoneDECommit` (`case 'manure_soil'`); `src/farmbench/engine/grazing.ts#penManureZoneSpread`;
  `src/farmbench/tools/registry/manure.ts#applyManure`;
  `src/farmbench/engine/manure-application.ts#manureSetbackCheck`;
  `src/farmbench/engine/agronomy.ts:2210` (zoneSoil read)
- `doc-verified`: `lat.md/spatial-internals.md#Cell nutrient and spray health`,
  `lat.md/environmental-systems.md` (manure application), `lat.md/tool-catalog.md`

## Outcome

**Broken for the agent.** The partial-manure kernel and setback semantics live in code, but the
kernel is unreachable from a tool, the public tool deposits to the wrong soil pool on zoned fields,
and the published buffer mask has no caller.

**Post-implementation (2026-12-31): fixed.** `apply_manure` resolves zone scope, writes `zoneSoils`,
`zoneApplicationLogs` and grid deltas, and refuses unknown zones; `spread_pen_manure` produces the
`manure_soil` work order that reaches `applyManureToZones`; `bufferMaskBlocked` gates
`applySprayToZones` — probe 4 + tests.

