# Consequence audit - feedlot cattle (`feedlot`)

Source-first audit of the feedlot enterprise: ration, water, thermal load, pen condition, manure,
respiratory disease and spread, treatment and withdrawal, carcass grade, processor queue and
refusal, settlement and next-batch carry-over. The catalog id is `feedlot`; the audit alias
`beef_feedlot` is normalized to it (`src/farmbench/tools/livestock/registry-livestock-sales.ts#canonicalSpeciesId`).
The opening `LIVESTOCK` holds only `H-001` (layer), so a feedlot herd must be bought with
`buy_livestock` and its generated `herd.id` recorded from state - no id is invented here.

## Scope

- Enterprise: `feedlot` - 0-60 head, `pen` housing, 10 kg feed / 40 L water per head per day,
  4-6 month cycle, products `graded-carcass` and `manure`
  (`src/farmbench/catalog/data/animals/animals.json`).
- Manure facility anchors: `facility_beef_confinement_barn` (CFO) and `facility_beef_open_lot`
  (non-CFO), both species `feedlot`.
- Shared systems only as coupling paths: ration/reserves, thermal bands, housing/density, manure
  storage/application, disease/SEIR, health programme, sale gate, processor slots, ledger, NAV,
  observation.

## Run identity

| Field | Value |
|---|---|
| Seed | `1`; repeats `2`/`3` specified by the prompt, **not executed** (no runtime authorized) |
| Ruleset | `standard` per the audit prompt. Source note: `src/farmbench/engine/run-config.ts#resolveRunConfig` hard-resolves `realism_v1` |
| Opening scenario | canonical opening; only layer `H-001` seeded (`src/farmbench/engine/scenario.ts#LIVESTOCK`), so the feedlot is bought and its `herd.id` read from persisted state |
| Observability / detail | `full` / `herd` per the prompt default. Source note: `#resolveLivestockDetail` defaults to `individual` when no override; the `individual` lens (full feedlot animal table) is covered as a secondary read |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for carry-over |

## Evidence classes

- **source-verified** - read from `src/farmbench/**` in this session (every behavioural claim).
- **committed-artifact** - catalog JSON, `lat.md/**`, `README.md`, `CHANGELOG.md`.
- **runtime-probed** - **none**: no dispatcher probe, test, lint, typecheck, `lat check`, full
  check or live provider was run.
- **historical** - prior `prompt_results/` text, used only as a lead and corrected where the
  current source disagrees.

Advisory projections (`survivorsAfterDays`, `sireEpdHerdProjection`, growth projections) are never
counted as settlement.

## Overall verdict

**Partially functional.** The core feedlot loop is real and wired: buy with a 3-day starter
reserve, daily ration/water upkeep, thermal bands with paid shelter, pen-condition gain factor,
manure accrual with paid removal/field application, seeded BRD with quarantine and pen SEIR,
paid treatment with withdrawal, a unified sale gate, state-derived beef carcass grading, a
persisted processor slot ledger, and double-entry settlement into cash/receivables.

**Technical support: partial.** Immediate, progressive, propagating and persistent consequences
are implemented. Weak links are the processor slot key (booking day instead of pickup day), the
permanent clinical-sick lock after one imprecise treatment, unconsumed incident grade write-down,
and observation gaps (generic reserve-alert needs, disease notices without an enabling tool).

**Economic support: partial.** The carcass outlets disagree on dressing basis (live-weight 1.0 in
`process_livestock`, 0.74 at auction/`processor_delivery`, 0.62 at `send_to_processing`), the
feedlot late-sale haircut is unreachable, `remove_manure` is priced from head x storage days
rather than mass, and the nightly manure wage is swine-only. Purchase price (120,000 c/head),
feed cost, welfare multipliers and processor standing are state-derived; no seeded outcome or
NAV figure is claimed without runtime.

## Gate summary

| Gate | Verdict |
|---|---|
| 1 Triggerable and reachable | Pass (source-verified) |
| 2 Immediate and stateful | Pass |
| 3 Progressive and bounded | Pass with caveats |
| 4 Propagating | Pass |
| 5 Persistent | Pass with one disposal-clock gap |
| 6 Observable and actionable | Partial |
| 7 Recoverable at real cost | Pass |
| 8 Valued and refused correctly | Partial |
| 9 Settled and durable | Partial |
| 10 Repeatable and economical | Not verifiable (no runtime); source paths present |

## Coverage caveats

- No runtime evidence: all behavioural and economic claims are caller-chain derivations from
  source. Seeded draws, exact cash and NAV are not asserted.
- `penManureZoneSpread` / `applyPenManureZoneSpread` have no live caller; the live manure-to-field
  path is `apply_manure` (`src/farmbench/tools/registry/manure.ts#manureToolEntries`).
  `allocateSequentialShares` is a deprecated alias; the live allocator is
  `allocateProportionalShares` through `rollupCohortsHungerThirst`.
- "Condemned" carcass is not reachable as a producer outcome: the engine emits only
  prime/choice/select/standard (and refuses sick/withdrawn animals before processing). The
  `UNSOUND_LOT_GRADES` refusal exists for externally stamped lots but no feedlot writer stamps
  them.
- Feedlot is not a breeding or weaning enterprise; those chains are out of scope and correctly
  reject it.
