# Consequence audit - grain storage and drying

Source-first audit of neglected, delayed, mistimed, contaminated or structurally
failed grain storage (hopper bin, `grain_bin`, `silo`) and the engine drying
procedure. No runtime probe was authorized or run (see `verification.md`).

## Scope

Primary: the `grain_bin_hopper` StructureState, the `grain_bin`/`silo`
InfrastructureAssetStates, the drying procedure in
`src/farmbench/engine/drying.ts` and its public wrappers
(`manage_storage`, `store_grain`, `bin_entry`, `repair_structure`,
`repair_infrastructure_asset`, `inspect_infrastructure_asset`, `sell_structure`).
Fields, trucks, elevator, buyers and markets are coupling paths only.

Opening facts (source-verified, `src/farmbench/engine/scenario.ts#STRUCTURES`,
`#OPENING_INFRASTRUCTURE`, `#buildStartingState`):

- `grain_bin_hopper`: StructureState, capacity 1,000 bu, condition 70,
  resale 800,000 cents, **no** `infrastructureAssetId`.
- `grain_bin` and `silo`: InfrastructureAssetKind assets at condition 70, due
  days 160 and 210 (`infrastructureDueDay`), with **no** linked StructureState.
- No persisted dryer (`state.dryer` absent) and no structure/dryer in the
  equipment catalog: 36 machine ids, none a grain dryer.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeats `2`, `3` specified, not executed) |
| Ruleset | `standard` |
| Opening scenario | canonical `standard` (`buildStartingState`) |
| Observability | `full` |
| Livestock detail | `herd` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 days for carryover / year-boundary claims |

## Evidence classes

- **source-verified** - read directly in `src/farmbench/**` at the symbols cited.
- **committed-artifact** - catalog JSON, `lat.md/` design docs, root docs.
- **runtime-probed** - none. Runtime was not re-probed; no probe is authorized.
- **historical** - prior reports in this folder, treated as leads only.

## Overall verdict

**Partially functional.**

### Technical support

Strong core, with named unreachable seams:

- Working: wet-holding clocks advance every phase (24 h/day) and are priced at
  Night; silo-heating loss; bin-mixing spoilage and grade downgrade; bin-prep
  multipliers read at Night; mycotoxin grade shared by every outlet through
  `effectiveGradeForLot`; co-storage contagion and paid isolation; storage pest
  growth, contamination and bait; dust-explosion draws with bounded structure,
  lot and liability loss; bale combustion; storm/flood condition loss; failed
  asset spoilage factor; drying with capacity cap, dry-matter shrink, once-keyed
  fuel and fee; partial-batch overflow keeps its wet clock; batch-queue
  persistence and restore validation.
- Broken or unreachable: the persisted dryer has no acquisition path, so
  `serviceDryer`, `dryerServiceAdjustedBatch`, dryer disposal and the Night dryer
  controller cannot economically exist (F-06-01); pest contamination is refused
  only on the haul path, not at sale (F-06-02); the oxygen probe has no writer
  (F-06-03); dust cleanup and the dust entry gate have no caller (F-06-04);
  wet/dry mixing refusal is skipped on transfer paths (F-06-05); dry-bean drying
  under the generic 60 C default always applies heat damage (F-06-06); the
  opening `grain_bin`/`silo` assets are unlinked from the only grain structure
  (F-06-07); bin-prep freshness is year-clipped (F-06-08).

### Economic results

- Storage and drying are priced, not free. Drying burns fuel at the calibrated
  0.02 gal/bu/moisture-point and posts a catalog fee; a 1,000 bu corn lot dried
  9 points costs roughly 92,000 cents of delivered fuel (at ~135 c/L) plus
  ~6,000 cents of fee, and loses ~106 bu of shrink (source-verified arithmetic).
- The cheaper commercial-drying overflow schedule (8 + 2/point + 2 cents/bu =
  28 cents/bu at 9 points, ~28,000 cents per 1,000 bu) is only reachable through
  `dryerServiceAdjustedBatch`, which has no caller. On-farm drying is therefore
  economically forced even when it is several times dearer.
- Paid recovery is real but partly optional: 4,000-cent pest bait can be
  skipped if the contaminated lot is sold at spot instead of hauled (F-06-02),
  and the 7,500-cent dust cleanup cannot be bought at all (F-06-04).
- A second season carries the same persisted lots, stamps and failure flags; no
  reset writer exists, so the economics do not silently improve at year
  rollover. The dryer-controller capital asset (900,000 cents, 60-acre minimum)
  can be bought while no dryer can exist, so its return is zero until F-06-01 is
  fixed.

## Gate verdicts

| Gate | Verdict |
|---|---|
| 1 Triggerable and reachable | PARTIAL |
| 2 Immediate and stateful | PASS |
| 3 Progressive and bounded | PASS |
| 4 Propagating | PARTIAL |
| 5 Persistent | PASS |
| 6 Observable and actionable | PARTIAL |
| 7 Recoverable at real cost | PARTIAL |
| 8 Valued and refused correctly | PARTIAL |
| 9 Settled and durable | PASS |
| 10 Repeatable and economical | PASS technically; PARTIAL economically |

## Coverage caveats

- Runtime was not re-probed. Every verdict is source-derived; no test, lint,
  typecheck, `lat check`, full check or provider was run.
- No grain-dryer machine id exists and none was invented. Drying is the engine
  procedure anchored on `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR`.
- `silo` has an InfrastructureAssetState but no grain-holding StructureState in
  the opening; silo-heating is exercised through any bushel structure holding a
  wet lot.
- Prior reports in this folder are historical leads; `findings-and-fixes.md`
  records each one as resolved or still open against current source.
