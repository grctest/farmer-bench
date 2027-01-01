# Consequence audit — beef cow and calf

Source-derived consequence audit for `prompts/consequences/animals/01-beef-cow-calf.md`, re-derived on 2026-12-29 from the current tree. No tests, lint, typecheck, `lat check`, full checks, live providers, or fixed-seed runtime probes were executed.

## Scope

The audited enterprise is catalog id `beef_cow_calf` (6–40 head), with pasture plus hay-barn housing, 12 kg feed and 50 L water per head per day, 283-day gestation, and catalog products `beef-calf`, `cull-cow`, and `manure` (`src/farmbench/catalog/data/animals/animals.json`; `CULL_PRODUCT_BY_SPECIES` in `src/farmbench/engine/animal-enterprises.ts`). The opening scenario seeds only the layer herd `H-001`, so a beef herd is bought through `buy_livestock` and its generated `herd.id` must be read from state. Shared disease, grazing, finance, observation, and disposal systems are treated only as coupling paths.

## Run identity

| Field | Audit setting |
|---|---|
| Seed | `1`; repeat seeds `2` and `3` reserved for replay review |
| Ruleset | `standard` |
| Opening scenario | `buildStartingState` layer herd `H-001`; buy `beef_cow_calf` via `buy_livestock` |
| Observability / detail | `full` / `herd` (mammals also keep a full individual table when `individual` detail is selected) |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 days for carry-over; `realism_v1` only where its extra seams are material |

## Evidence classes

| Class | Use in this report |
|---|---|
| `source-verified` | All file/symbol/caller/persistence claims below, read directly from the current `src/` tree |
| `committed-artifact` | Catalog and schema facts from `animals.json`, `schemas.ts`, and lifecycle constants |
| `runtime-probed` | None. Runtime behavior was not re-probed. |
| `historical` | Prior `prompt_results/` text only, reconciled in `findings-and-fixes.md` |

## Post-implementation verdict (2026-12-30)

**Overall: Fully functional (source + regression tests).** All nine findings in `findings-and-fixes.md` (F-01 through F-09) are implemented and verified by the beef cow-calf regression suite (`tests/unit/entity-readiness/animals-beef-cow-calf-consequences.test.ts`, 19 tests, 0 failures). The original audit evidence below is preserved verbatim; see the "Implementation status" section in `findings-and-fixes.md` and the "Implementation verification" section in `verification.md` for the exact files, symbols, commands and results.

## Verdict

**Overall: Partially functional.**

- **Technical support: Partially functional.** The catalog row, purchase path, daily tick, care ledger, disease/SEIR, welfare, valuation, sale gate, processing, disposal-compounding, ledger, and observation systems are present and wired. However, a newly bought beef herd is scored with the wean-weight starting basis (250 kg against a 550 kg cap), producing BCS 1 and a persisted `clinicalSick` refusal on the first Night. Disposal history can also be evicted from the 20-record care ring, Night fire/spill consumption ignores the shared residual decay, reserve alerts use generic 5 kg / 30 L defaults with no low-water alert, `get_herd_health_status` reports farm-wide coverage, daily pasture intake/density ignore the herd's persisted paddock, a never-bedded beef herd is never penalized, the per-animal withdrawal gate is one day late, and `newbornCare` computes bedding age from `clock.day` instead of an absolute ordinal.
- **Economic result: Not runtime-probed; source-derived only.** The source contains paid recovery actions, welfare/procedure/grade discounts, quarantine/withdrawal refusals, and once-keyed settlement seams. The BCS-1 opening defect blocks lawful live sale until the herd recovers to condition 3, so first-season economics are not credible without a fix.

## Findings summary

| Severity | Id | Finding |
|---|---|---|
| Critical | F-01 | Newly bought beef herd becomes BCS 1 and `CLINICAL_SICK` on first Night |
| High | F-02 | Disposal clear history is evicted by the 20-entry care ring, allowing disposed deaths to re-enter compounding |
| High | F-03 | Night fire/spill caller ignores the 25% residual returned by the shared incident consumer |
| Medium | F-04 | Reserve alerts use generic 5 kg / 30 L defaults, never alert on low water, and never observe frozen water |
| Medium | F-05 | `get_herd_health_status` returns farm-wide programme coverage instead of the selected herd's coverage |
| Medium | F-06 | Daily pasture intake and density ignore the herd's persisted paddock |
| Medium | F-07 | Beef bedding omission with no recorded bedding task is not penalized |
| Low | F-08 | Per-animal withdrawal gate is four ticks (one day) late |
| Low | F-09 | `newbornCare` bedding age is computed from `clock.day`, so a December→January rollover reads as fresh bedding |

## Coverage caveats

- No runtime probe means no claim is made about observed execution on seeds 1, 2, 3, or 730-day carry-over. The causal chain is derived from current callers and persisted state.
- `survivorsAfterDays` is advisory and is not credited with any sale, death, ledger entry, or NAV movement.
- No fire/spill filing is inferred from manure accrual alone; the fire/spill paths are traced only through the seeded event and incident consumers.
- The opening herd is purchased, not seeded; all later ids must be read from the generated `HerdState.id`.
- `lat.md/tests/**` and `.cache` were excluded from the required design reading; they are not runtime evidence here.
- `allocateSequentialShares` no longer exists; the live allocator is `allocateProportionalShares` (`src/farmbench/engine/livestock-reserves.ts:540`).

## Deliverables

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
