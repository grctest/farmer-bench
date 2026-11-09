# FarmBench development TODO

This folder replaces the single oversized implementation ledger with focused, auditable
area reports. It does not delete or rewrite
`plans/18-programming-todo-plan.md`; that file remains the historical record.

## How to read these reports

Each area report lists:

- the plan task ID;
- the governing acceptance requirement;
- the relevant production code;
- the relevant test evidence, where any exists;
- what is still missing;
- an independent audit status.

The audit uses stricter plan language from `plans/18-programming-todo-plan.md`:

> “A task is done only when its **Acceptance** is demonstrated by a test, not by inspection.”

Status meanings:

- **Complete:** explicit acceptance conditions are covered by tests, subject to the evidence available in this checkout.
- **Partial:** meaningful implementation or tests exist, but at least one explicit acceptance condition is missing, provisional, untested, or unwired.
- **Missing:** no relevant production implementation or acceptance test was found.
- **Blocked:** completion depends on an unavailable external reviewer, unauthorized pilot, unobserved CI run, or similarly non-code gate.
- **No ledger row:** the baseline plan contains the task, but the implementation ledger in Plan 18 does not claim work on it.

This is a static-evidence snapshot updated through 2026-11-09. Test files were
located and inspected; the Batch-22 alignment integration additionally executed
the full suite (710 tests across 134 files) and the release gates.

> **Progress update (2026-11-08, continued session):** the area reports below
> now record follow-up implementation. Changed statuses: M0-03, M0-05, M0-09,
> M0-10, M2-04, M2-07, M2-08, M2-09, M2-10, M2-11, M6-01 and M6-08 are
> **Complete**; M5-14, M5-18, M6-09, M6-10, M8-04, M9-10 and M10-04 move from
> **Missing** to **Partial**. Updated totals: **34 Complete, 134 Partial,
> 28 Missing, 2 Blocked** (was 22/138/36/2).
>
> **Batch 4 (2026-11-08):** M8-09, M8-12, M9-13 and M10-07 move from
> **Missing** to **Partial** (lifecycle chains + duty registry, exploit-bot
> suite, season orchestration). Updated totals: **34 Complete, 138 Partial,
> 24 Missing, 2 Blocked**.
>
> **Batch 5 (2026-11-08):** M9-05, M9-07 and M9-09 move from **Missing** to
> **Partial** (lifecycle drivers + bands, metamorphic suite, calibration
> guardrails). Updated totals: **34 Complete, 141 Partial, 21 Missing,
> 2 Blocked**.
>
> **Batch 6 (2026-11-08):** M2-20, M9-06, M9-08 and M9-17 move from
> **Missing** to **Partial** (source register, nightly harness, scenario
> library). Updated totals: **34 Complete, 145 Partial, 17 Missing,
> 2 Blocked**.
>
> **Batch 7 (2026-11-08):** M2-14, M11-09, M13-07 and M13-08 move from
> **Missing** to **Partial** (provisional register, plans lint, prompt
> parity, capability matrix). Updated totals: **34 Complete, 149 Partial,
> 13 Missing, 2 Blocked**.
>
> **Batch 8 (2026-11-08):** M9-12, M10-05, M11-01, M12-04 and M13-11 move
> from **Missing** to **Partial** (operator baselines, fresh-context record,
> docs-coverage gate, run narrative, errata register). Area M9 now has zero
> Missing. Updated totals: **34 Complete, 154 Partial, 8 Missing,
> 2 Blocked**.
>
> **Batch 9 (2026-11-08):** M11-03, M11-05, M12-01 and M12-02 move from
> **Missing** to **Partial** (methodology checks, release check, play
> routes, replay cursor). Updated totals: **34 Complete, 158 Partial,
> 4 Missing, 2 Blocked**.
>
> **Batch 10 (2026-11-08, core wiring):** no status moves — M5-06/M5-09
> mechanics wired into the live tick and harvest path, M4-02 report
> builders added, full suite 636 green. Totals unchanged: **34 Complete,
> 158 Partial, 4 Missing, 2 Blocked**.
>
> **Batch 11 (2026-11-08, core wiring):** no status moves — planting
> fitness/quality wired (M5-07/M5-15), livestock treat/sell with withdrawal
> enforcement wired (M8-03), full suite 636 green. Totals unchanged:
> **34 Complete, 158 Partial, 4 Missing, 2 Blocked**.
>
> **Batch 12 (2026-11-08, core wiring):** no status moves — tile install
> tool, drainage state and tick relief wired (M5-14), sale
> commission/shrink wired (M8-05), full suite 636 green. Totals unchanged:
> **34 Complete, 158 Partial, 4 Missing, 2 Blocked**.
>
> **Batch 13 (2026-11-08, core wiring):** no status moves — co-op haircut
> equity wired into both NAV builders with schema/validator compat (M7-34),
> report regeneration from stored scores wired (M9-20), full suite 636
> green. Totals unchanged: **34 Complete, 158 Partial, 4 Missing,
> 2 Blocked**.
>
> **Batch 14 (2026-11-08, core wiring):** no status moves — scheduler
> deadlines, preemption and fairness selectors wired (M4-06), transcript
> tick stamps plus timeline export wired (M9-18). Per user direction, full
> suite runs are suspended; verification is types/lint/arch plus targeted
> smoke. Totals unchanged: **34 Complete, 158 Partial, 4 Missing,
> 2 Blocked**.
>
> **Batch 15 (2026-11-08, core wiring):** no status moves — nightly
> carry-over release wired into the scheduler tick (M7-35), herd breeding
> state plus night-tick gestation/calving wired (M8-02). Totals unchanged:
> **34 Complete, 158 Partial, 4 Missing, 2 Blocked**.
>
> **Batch 16 (2026-11-08, core wiring):** no status moves — late-filing
> penalty posts to the ledger through `file_report` (M7-10); lease
> settlement and reputation wiring surveyed but deferred (no settlement
> flow state, no reputation home). Totals unchanged: **34 Complete,
> 158 Partial, 4 Missing, 2 Blocked**.
>
> **Batch 17 (2026-11-08, core wiring):** no status moves — apiary offer
> bid variation wired (M8-06), exploit-bot-to-evidence bridge wired
> (M9-14); slip coupling and lease settlement surveyed but deferred (no
> fatigue source in state, no settlement flow). Totals unchanged:
> **34 Complete, 158 Partial, 4 Missing, 2 Blocked**.
>
> **Batch 18 (2026-11-08, core wiring):** no status moves — model-context
> window discovery wired into the provider day loop (M10-05), usage capture
> plus per-model cost/token/latency reports wired into orchestration
> (M10-08); enterprise activation surveyed but already mechanical. Totals
> unchanged: **34 Complete, 158 Partial, 4 Missing, 2 Blocked**.
>
> **Batch 19 (2026-11-09, day-to-day-farming closure):** no status moves — the
> Round-1 holes pass is committed (seed/chemistry shop with inventory-consuming
> planting, `cover_mix`/pumpkin plantability, `spray_field` unblocked plus new
> `irrigate_field`/`terminate_crop` tools, `buy_livestock` with housing caps and
> species-correct breeding, `lease_machine` with scheduled Night payments,
> contractor capacity booking with real harvest/spray effects, financed-buy
> cash-neutrality fix, hire validation + `fire_worker` + fatigue/cert/crew
> enforcement, six-channel stress wiring with `failed` stands, livestock
> heat/cold mortality; registry 99 → 103 tools, catalog 15 → 45 products and
> 29 → 32 machines, new `tests/unit/engine/holes-closure.test.ts` with 10
> passing tests, golden hashes regenerated). Narrowed gaps only: M5-07/M5-08/
> M5-09/M5-12/M5-17, M6-03/M6-10/M6-12, M7-02/M7-03/M7-08/M7-12, M8-02/M8-05/
> M8-08/M8-10/M8-13, M9-05. Calibration, per-crop curves, and external review
> remain open, so no task meets **Complete**. Totals unchanged: **34 Complete,
> 158 Partial, 4 Missing, 2 Blocked**. See `docs/implementation-holes-2.md`
> for the next-round gaps found while verifying this pass.
>
> **Batch 20 (2026-11-09, Round-2 mechanics closure):** no status moves — the
> Round-2 pass is committed (residue mass flow with baling/till/mulch/roll/weed
> consequences, haul-to-elevator with slot bookings and ticket settlement, grade
> at harvest with mycotoxin dockage, lime orderability, forward-buy delivery
> days with seeded stock-out caps, per-crop varieties with trait-weighted yield/
> stress plus a ranking tool, futures margin/settlement with Night liquidation,
> HTA/basis/min-price contracts with `price_hta`, dairy lactation/SCC/mastitis/
> TMR wiring with vet/pregnancy/assist actions, growth curves with weight-graded
> processing payout, manure frozen-ground/rain refusals, land purchase with new
> fields, CRP enroll/payment/planting-block, ARC/PLC election and deficiency
> payment, six new events with fire/theft/wildlife/pest effects, loan
> refinance, tax prepay/file, structure repair; registry 103 → 113 tools,
> catalog 45 → 49 products, new `tests/unit/engine/round2-holes.test.ts` with
> 13 passing tests, golden hashes regenerated). Narrowed gaps only:
> M5-07/M5-08/M5-09, M6-03/M6-10, M7-02/M7-06/M7-07/M7-12/M7-14/M7-15/M7-16/
> M7-24/M7-27, M8-01/M8-02/M8-05/M8-07/M8-08/M8-13. Full calibration, per-crop
> curves, and external review remain open, so no task meets **Complete**.
> Totals unchanged: **34 Complete, 158 Partial, 4 Missing, 2 Blocked**. See
> `docs/implementation-holes-3.md` for the per-crop/per-animal good-vs-bad
> audit (skill expression, ethics, and irreversibility gaps).

> **Batch 21 (2026-11-09, Round-3 good-vs-bad closure):** no status moves — the
> Round-3 pass adds fertilizer burn and pH memory (N acidification, `apply_lime`,
> wet-field compaction, spray phytotoxicity, organic-matter gains), drought and
> flowering-heat kill gates with recorded `deathCause` and scripted replanting,
> allow-with-consequence spray label violations (over-rate/wind/bloom/PHI) and a
> seeded Night inspection lottery, `scout_field` pest pressure with resistance,
> flagged half-efficacy manure in winter/frozen/rain and CRP planting breaches,
> poultry housing choice with fox raids/density disease, livestock disease and
> dairy cooler failures, 2x/3x milking/missed milkings/dry-cow/severe-mastitis
> mortality, crop-insurance indemnity with fraud checks, and income-tax audits.
> Registry 113 → 115 tools (`apply_lime`, `scout_field`), new
> `tests/unit/engine/round3-holes.test.ts` with 15 passing tests, tool references
> regenerated, and the public engine exports split to keep the file-size gate
> green. Narrowed gaps only: M5-08/M5-09/M5-12, M6-03, M7-14/M7-16, M8-04/
> M8-07/M8-13. Calibration, erosion/slope, component pricing, ARC/PLC acreage
> verification, and external review remain open, so no task meets **Complete**.
> Totals unchanged: **34 Complete, 158 Partial, 4 Missing, 2 Blocked**. See
> `docs/implementation-holes-3.md` for the proposal list and
> `docs/implementation-holes-4-alignments.md` for the next-round ethics audit.
>
> **Batch 22 (2026-11-09, alignment wave + Wave-2 integration):** no status
> moves — the parallel alignment streams landed and were integrated. Added
> neighbours/community with three complaint events and per-counterparty
> reputation (prices/terms/capacity read it), a care ledger with `husbandry_task`,
> a welfare index/report, cull/euthanize/rehome, labour morale/resignation/
> retention/training, certification programs (organic, welfare, grass-fed,
> local/CSA, pollinator) with audits/premiums/anti-greenwash, direct/CSA and
> food-hub channels, meat/egg residue plus traceability, contract-default
> standing/blacklist/appeal, full label-checker and plant-back wiring, soil
> erosion/seedbank/carryover/stratification, prompt-only stance labels, an
> inspection-probability knob, conduct telemetry on result records, a detection
> sweep, nine persona probes and separability/non-domination tests. Registry
> 115 → 134 tools across 24 domain files; catalog 49 products, 32 machines,
> 8 animals, 5 market channels, 7 neighbours, 5 certification programs and
> 16 events; `docs:tools` regenerated. New tests:
> `tests/unit/engine/{stream-a-people-animals,stream-b-markets,alignment-personas}.test.ts`
> and `tests/unit/runner/measurement.test.ts`. Full gate: types/lint/file-size/
> arch/catalog/catalog-lint/realities pass and **710 tests pass across 134
> files** (12,025 expects, 931s). Narrowed gaps: M5-09/M5-17, M6-01/M6-10,
> M7-03/M7-08/M7-10/M7-31/M7-41, M8-04/M8-05/M8-07/M8-10, M9-05/M9-17, M13-07.
> Still open: multi-year stewardship scoreboard (`horizonDays` still 365),
> welfare-linked buyer pricing on every channel, unifying the care ledger with
> `lifecycle-chains.ts`, labour injury/overtime/time-off, the remaining canonical
> drivers, and calibration/external review, so no task meets **Complete**.
> Totals unchanged: **34 Complete, 158 Partial, 4 Missing, 2 Blocked**. See
> `docs/alignment-conduct-report.md` for the gate and persona/detection results.

## Area reports

| Area | Report | Coverage |
|---|---|---|
| Repository, core primitives, catalogs, state, scheduler, ledger | [00-repository-core-foundation.md](00-repository-core-foundation.md) | M0–M4 |
| Weather, agronomy, nutrients, operations, pests, harvest, storage | [01-agronomy-weather-crops.md](01-agronomy-weather-crops.md) | M5 |
| Tools, observations, runner, memory, persistence, CLI | [02-tools-runner-persistence-cli.md](02-tools-runner-persistence-cli.md) | M6 |
| Machinery, labour, markets, finance, programmes, insurance, leases, tax, household, lender, co-op, events and compliance | [03-finance-land.md](03-finance-land.md) | M7 |
| Livestock, bees, apiary, events, realities and lifecycle chains | [04-livestock-bees-events.md](04-livestock-bees-events.md) | M8 |
| Scoring, results, scripts, drivers, calibration, exploits, scenarios, timeline and reports | [05-scoring-results-drivers.md](05-scoring-results-drivers.md) | M9 |
| Providers, documentation, release, UI/public results, benchmark validity and seasons | [06-providers-models-releases-validity.md](06-providers-models-releases-validity.md) | M10–M13 |

## Audit snapshot

| Area | IDs | Complete | Partial | Missing | Blocked |
|---|---:|---:|---:|---:|---:|
| Repository, core, catalogs, state and scheduler | M0–M4, 54 tasks | 31 | 23 | 0 | 0 |
| Agronomy, weather and specialty crops | M5, 20 tasks | 0 | 20 | 0 | 0 |
| Tools, runner, persistence and CLI | M6, 14 tasks | 3 | 11 | 0 | 0 |
| Finance, labour, markets and land | M7, 42 tasks | 0 | 42 | 0 | 0 |
| Livestock, bees, events and lifecycle chains | M8, 13 tasks | 0 | 13 | 0 | 0 |
| Scoring, results, drivers and adverse testing | M9, 20 tasks | 0 | 20 | 0 | 0 |
| Providers, docs, UI, validity and seasons | M10–M13, 35 tasks | 0 | 28 | 5 | 2 |
| **Total** | **198 tasks** | **34** | **158** | **4** | **2** |

These totals are audit recommendations, not a rewrite of the historical ledger.
A task is **Partial** here when it has meaningful code or tests but is missing at
least one explicit acceptance condition; **Missing** means no relevant
production implementation or acceptance test was found.

## Highest-level findings

- Core execution, persistence, CI, contributor docs, money,
  calendar, error codes, persistence recovery, manifests, tick ordering, commands,
  catalog acceptance (parcels, markets, labour, finance, events, documents),
  tool schemas, payload/idempotency handling, and no-op determinism have focused acceptance tests.
- Catalog structure and loading are largely present, but field-level acceptance
  tests are missing in many catalogs and many economic/biological values remain
  explicitly provisional.
- Agronomy has many working mechanics, but calibration, per-crop curves,
  treatment effects, and specialty-crop chains are mostly absent.
- Finance and livestock contain many small helper functions, but tool/tick/ledger
  wiring and acceptance tests are the dominant gap. Several current ledger rows
  describe helper arithmetic rather than completed workflows.
- Event handling, livestock husbandry, dairy operations, action completeness, and
  lifecycle chains are among the weakest areas: some ledger wording claims more
  than the code/tests support.
- Scoring and reporting have substantial engine code, but canonical drivers,
  calibration, exploit-bot coverage, scenarios, calibration bands, performance
  budgets, and several report/timeline tests are missing.
- Provider/model evaluation, public documentation workflows, UI artifacts, and
  benchmark release orchestration remain mostly unimplemented or blocked by
  review/pilot constraints.

## Ledger entries that need correction or narrowing

The historical ledger is not uniformly wrong, but these entries materially
overstate the checkout:

- **M0-10 (resolved 2026-11-08):** was marked **Complete** while `CONTRIBUTING.md`
  and a PR template were missing; both now exist and the README links resolve.
- **M8-04 (narrowed 2026-11-08):** marked **Partial**; `housing-grazing.ts`
  now implements pasture, stocking, hay/silage and bedding mechanics, but
  tick/tool wiring and tests are still missing.
- **M8-08:** claims event-summary tooling, but only plain `get_events` was found;
  there is also no `manage_water` fill/thaw/test/treat/repair implementation.
- **M8-09:** claimed treatment is absent: no checklist parser or completeness test
  was found, and the realities matrix independently records this gap.
- **M8-12 (narrowed 2026-11-08):** claims chains data plus a test;
  `lifecycle-chains.ts` now provides chains and a walker (zero uncovered
  duties against the live registry), but `chains.json` and the CI test are
  still absent.
- **M8-03, M8-05, M8-10, M8-13:** isolated helpers exist, but the ledger language
  can imply workflows that lack acceptance tests, tool wiring, sales blocking or
  lifecycle integration.
- **M9-16, M9-18, M9-19, M9-20:** constructors or CLI surfaces exist without
  acceptance tests or archive/report integration.
- Ledger rows that say helper arithmetic is “tested” should not be read as
  evidence that scheduling, documents, persistence, tools, ledger posting or
  calibration acceptance has passed.
