# Consequence audit — forage harvest and storage

Source-first audit of the four scoped forage implements (`baler_hay_equipment`, `forage_cutter`, `roller`, `mulcher`) and their harvest / storage consequences. Re-derived from the current tree on 2026-12-28; prior reports were treated as historical leads only.

## Run identity

| Field | Value |
|---|---|
| Seed / ruleset | 1 / `standard` (repeats 2 and 3) |
| Opening scenario | `buildStartingState` (opening cash 10,000,000¢, debt 0, one leased field, one layer herd `H-001` at 60 head) |
| Observability / detail | `full` / livestock detail `herd` |
| Perturbation / difficulty / stance / horizon | `baseline` / `standard` / `pragmatist` / 365 days |
| Extensions | 730-day multi-season horizon for cover/forage legacy; `realism_v1` for zoned fields |
| Runtime probing | **Not performed.** No minimal fixed-seed public-dispatcher probe was authorized for this pass. |

## Scope

Primary assets are the four catalog implements:

| Catalog `equipmentId` | Kind | Mount | hp | Width | Rate | Lead | Capabilities |
|---|---|---|---|---|---|---|---|
| `baler_hay_equipment` | baler | tractor | 75 | 1.5 m | width-derived | 7 d | `bale_straw`, `bale_forage` |
| `forage_cutter` | mower | tractor | 75 | 4.6 m | 5.5 ac/h | 7 d | `harvest`, `terminate_cover`, `mow_forage`, `rake_forage` |
| `roller` | roller | tractor | 75 | 6.1 m | width-derived | 0 d | `roll` |
| `mulcher` | mulcher | tractor | 75 | 4.6 m | 8 ac/h | 0 d | `mulch`, `terminate_cover` |

None of the four is in the opening `starting_fleet`; every opening instance in this audit is a purchased/leased unit with a generated `machineId` (`nextMachineId`), and the catalog `equipmentId` is carried as `equipmentId`. Tractor, fields, forage lots, storage kinds, herd, labour and markets are coupling paths only.

## Evidence classes

- **source-verified** — the symbol, call path and persisted-state effect were read in the current `src/` tree.
- **committed-artifact** — not used in this pass.
- **runtime-probed** — not used; no runtime probe was authorized.
- **historical** — prior `prompt_results/` reports.

Every material claim below is labelled `source-verified` unless explicitly marked `historical`.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** Every scoped tool, work order, mutation, alert and settlement anchor exists and most paths are live. Four advertised consequence seams are not wired: mower calibration is mathematically inert (no writer for `mowerSettings`), mulcher calibration has zero callers, the baler calibration debit reads the tractor's calibration stamp (so every bale always loses 6% quality), and the Night baler branch looks up a non-existent `L-<orderId>` lot id. In addition, the barn bale-combustion/contagion path cannot see `manage_forage` bales (no `storageStructureId`, no top-level `moisturePct`), the winter ration path does not apply the unsafe-forage consumption gate, the `customHireWindow`/`quoteCustomHireReplacement` replacement seam has zero callers, repeated `rake_forage` can mint quality up to 100 (no once-per-windrow guard), and there is no forage-equipment cleaning seam.
- **Economic result: Partially functional.** Forage pricing, storage spoilage, combustion loss, testing, emergency feed purchase, repair, resale/auction and NAV all settle once from persisted state. Wet/high-moisture bale buyer refusal and the severe-moisture heating/unsaleable branch are unreachable through the live bale path because `baleForage` refuses bales at `>= 22%` moisture; the only live "wet" consequences are the 18–22% nightly combustion draw and a 0.75 moisture value factor.

## Caveats

- No fixed-seed dispatcher probe was run; all behaviour derives from source reading.
- Numbers quoted as "bounded" are clamped in source but were not exercised at runtime.
- `forageGradeAfterRain` is a helper with zero live callers; rain grade loss is delivered through `harvestQualityOverlay` inside `baleForage` instead.
- Storage "move to better storage" is not a tool path; a bale's `storageId` is immutable after baling.

## Report contents

- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md)
- [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md)
- [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md)
- [gate-04-propagating.md](gate-04-propagating.md)
- [gate-05-persistent.md](gate-05-persistent.md)
- [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md)
- [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md)
- [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md)
- [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md)
- [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
