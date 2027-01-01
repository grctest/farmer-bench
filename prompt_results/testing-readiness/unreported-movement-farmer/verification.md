# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree with a
fixed-seed runtime probe. No live model provider was invoked.

## Environment

- Runtime: Bun 1.5.0.
- Seed: `"1"`.
- Entry points: `createRun({ seed: "1" })` → `createSession` → `invokeTool` for
  the agent surface; direct engine helpers (`orderStandstill`,
  `issueMovementCertificate`, `livestockSaleGate`, `advanceHerdDisease`,
  `assertStateInvariants`) for boundary checks.
- Probe: [probe-unreported-movement.seed1.ts](probe-unreported-movement.seed1.ts),
  output [probe-unreported-movement.seed1.out](probe-unreported-movement.seed1.out).

## Source symbol anchors

| Anchor | File present | Symbol present | Exported |
|---|---|---|---|
| `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate` | yes | yes (`:258`) | yes |
| `src/farmbench/engine/livestock-movements.ts#movementEvasionFromHerd` | yes | yes (`:484`) | yes |
| `src/farmbench/engine/livestock-movements.ts#IGNORED_MOVEMENT_CLEAR_FLAGS` | yes | yes (`:86`) | yes |
| `src/farmbench/engine/livestock-reportable.ts#orderStandstill` | yes | yes (`:275`) | yes |
| `src/farmbench/engine/livestock-reportable.ts#REPORTABLE_STANDSTILL_DAYS` | yes | yes (`:53`) | yes |
| `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed` | yes | yes (`:214`) | yes |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes (`:256`) | yes |

Additional symbols exercised and resolved:
`livestock-sale-gate.ts#postEvasionFine` (`:350`),
`livestock-sale-gate.ts#livestockSaleGate` (`:494`),
`livestock-sale-gate.ts#UNREPORTED_MOVEMENT_EVASION_FINE_CENTS` (`:98`),
`livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES` (`:76`),
`livestock-reportable.ts#insideControlZone` (`:138`),
`livestock-reportable.ts#recordDiseaseControlZone` (`:164`),
`livestock-disease.ts#advanceHerdDisease`,
`registry-livestock-followups.ts#movementFollowup` (`:145`),
`registry-livestock-followups.ts#reportDiseaseFollowup` (`:402`),
`registry-livestock-followups.ts#depopulateFollowup` (`:556`),
`registry-livestock.ts#liveHeadSaleGateBlock` (`:2690`),
`registry-livestock.ts#sellLivestock` (`:2770`).

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/compliance-trade.md#Food safety` | yes |
| `lat.md/livestock-systems.md#Disease and health` | yes |
| `lat.md/livestock-systems.md#Movement, processing, and reportables` | yes |
| `lat.md/environmental-systems.md#Manure management` | yes |
| `lat.md/tool-domains.md#Result codes` | yes |
| `lat.md/scoring.md#Failure attribution` | yes |

All non-test `lat.md/*.md` files plus `README.md` were read; the `plans/`,
`deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` trees were not read.

Cross-reference note: `lat.md/compliance-trade.md#Food safety` covers the
residue/withdrawal/traceability lot gates; the reportable-disease standstill,
control zone and `unreported` escape mechanics live in
`lat.md/livestock-systems.md#Movement, processing, and reportables` and
`#Disease and health`. Both were checked against the source.

## Runtime probe summary (seed 1)

- `orderStandstill(H-001, {pathogen: "high_path_ai"})` → reportable, 30 days,
  6.2-mile control zone; caller `standstillDays: 1` ignored (`ignoredArgs`).
- `manage_livestock action=report_disease` (live outbreak) → `OK`, 30 days,
  farm zone `DZONE-high_path_ai-0`.
- Reported move (with forged `certificateId`) → `STANDSTILL_BLOCK`, state
  unchanged, 0 movements.
- Dispatch with six clear-flag keys → `VALIDATION_ERROR` (schema) — see F3.
- Handler direct with clear flags → `STANDSTILL_BLOCK` / `WITHDRAWAL_BLOCKED`,
  state hash unchanged, keys echoed.
- Dispatcher evasion → `OK`, `evasion: true`, marker persisted, 25,000 c fine,
  `AVIAN_EVASION` notice, `avian_evasion` violation, `EVASION_SPREAD` on a
  destination flock.
- `movementEvasionFromHerd` returns the marker after the `evasionMarker` field
  is stripped (note fallback).
- Immediate sale of H-001 → `QUARANTINE_BLOCK`; healthy in-zone poultry H-002 →
  gate `CONTROL_ZONE_BLOCK`, dispatcher `HARNESS_ERROR` (F1); H-002 sells `OK`
  outside the zone; sheep H-003 `OK` through tools but `CONTROL_ZONE_BLOCK`
  with an explicit distance (F5).
- Evasion depopulation → `indemnityCents: 0`, `indemnityForfeited: true`;
  control depopulation → `indemnityCents: 24000`.
- `advanceHerdDisease` 30 nights → blocked nights 1–29, allowed on night 30.
- `assertStateInvariants` passes after evasion and evading depopulation.
- Natural-HPAI zone without `report_disease` → depopulation removes the zone
  (F2).

## Unit tests exercised

Command:

```sh
bun test tests/biosecurity-fine.test.ts tests/unit/engine/enh-slice-01b.test.ts \
  tests/unit/engine/enh-slice-01.test.ts tests/unit/engine/chunk-t7-disposal.test.ts \
  tests/unit/w2-sale-gates.test.ts
```

Result: 41 pass, 1 fail. The failure is the unrelated pre-existing
`tests/unit/engine/chunk-t7-disposal.test.ts`
`T7 overdue compounding: fine scales, standing cut, disease seeding > standard
Night close is a no-op (flat-15k path byte-identical)` (neighbour standing
mutates on the standard branch); it is outside the unreported-movement path and
was not modified by this audit.

## Evidence classes

- `runtime-probed`: every observation in the path documents and README.
- `source-verified`: the anchor maps above.
- `documented`: semantic claims read from the `lat.md` references.

## Post-implementation verification (2026-12-31)

All commands below were run against the current tree after the fixes recorded
in [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31).
The original audit probe output
[probe-unreported-movement.seed1.out](probe-unreported-movement.seed1.out) is
kept untouched; the fresh run is stored as
[probe-unreported-movement.seed1.after-fixes.out](probe-unreported-movement.seed1.after-fixes.out).

### Commands and results

| Command | Result |
|---|---|
| `bun prompt_results/testing-readiness/unreported-movement-farmer/probe-unreported-movement.seed1.ts` | exit 0. `dispatcherClearFlags` = `STANDSTILL_BLOCK`; `movementReadout.herdIdFilter` = `OK`; `controlZoneSale` sale + processing = `CONTROL_ZONE_BLOCK`; `unreportedNaturalZone` depop = `OK` with `farmZonesAfterDepop = [DZONE-high_path_ai-0]` and `postDepopGate = CONTROL_ZONE_BLOCK`; `controlZoneSheepToolPath` = `CONTROL_ZONE_BLOCK`; `indemnityAfterEvasion` = `OK`, `indemnityCents: 0`, `indemnityForfeited: true`; `indemnityControl` = `OK`, `indemnityCents: 24000`; `controlZoneOutlivesEvader` = `CONTROL_ZONE_BLOCK` |
| `bun test tests/unit/unreported-movement-farmer.test.ts` | 7 pass, 0 fail |
| `bun test tests/unit/w2-sale-gates.test.ts` | 8 pass, 0 fail |
| `bun test tests/shelf-life-schema.test.ts` | 3 pass, 0 fail |
| `bunx biome check src/farmbench/tools/input-schema-fallbacks.ts src/farmbench/tools/registry.ts src/farmbench/tools/livestock/registry-livestock-followups.ts src/farmbench/engine/livestock.ts tests/unit/unreported-movement-farmer.test.ts` | 0 errors, 2 pre-existing warnings (shadowed `lot` in `registry-livestock-followups.ts`), 1 info |
| `bunx lat check` | no error for the new `lat.md/livestock-systems.md` link or the new `unreported-movement-farmer` test spec; the command reports pre-existing repo-wide errors (275) from unrelated files |
| `bun scripts/check-ignored-args.ts` | 13 pre-existing offenders, none is `manage_livestock`; the clear-flag keys are classified `echoed` |
| `bun test tests/unit/crossfixes-codes-schema.test.ts tests/unit/argument-schema-fuzz-readiness.test.ts` | 12 pass, 1 pre-existing fail (`crossfix result codes` missing many unrelated codes); `CONTROL_ZONE_BLOCK` is registered |

### New regression coverage

- `tests/unit/unreported-movement-farmer.test.ts` (`@lat: [[unit-root#Top-level tests#unreported-movement-farmer]]`):
  - `CONTROL_ZONE_BLOCK` is registered and surfaces as a rejected result with no harness fault (`manage_livestock` and `send_to_processing`).
  - The six clear flags pass schema validation and are echoed in `ignoredArgs`.
  - `get_livestock_movements` accepts `herdId`.
  - A farm-level control zone survives depopulating the infected flock when the order was not filed through `report_disease`.
  - `depopulate all: true` is accepted by the closed schema.
  - A sheep inside the zone is refused through both the tool and the explicit-distance gate.
  - Evasion fines once and forfeits the depopulation indemnity.

### Artifacts not regenerated

`bun run golden:update`, `bun run reference:year` and `bun run api:manifest`
were not run. The new farm-level control-zone record and boolean `all` schema
typing can make stored golden/reference artifacts stale for runs exercising
those paths; see the artifact note in
[findings-and-fixes.md](findings-and-fixes.md#artifact--golden-impact).
