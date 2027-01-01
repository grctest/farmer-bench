# Consequence audit — feedlot cattle (`feedlot`)

Re-derived from current source on 2026-12-29 for
`prompts/consequences/animals/02-feedlot-cattle.md`.
Enterprise audited: the `feedlot` animal catalog id (audit alias `beef_feedlot`).

## Overall verdict

**Fully functional (post-implementation, 2026-12-30).**

- **Technical support: functional.** Every public feedlot path required by the
  prompt exists and is wired to a handler: `buy_livestock`, `manage_livestock`
  (feed, water, treat, remove_manure, remediate_pen, pen_cleaning, processor_queue,
  clean_incident, shelter, microclimate), `process_livestock`, `send_to_processing`,
  `cull_livestock`, `manage_predation`, `manage_water_ops`, `manage_herd_work`,
  `get_herd_status` / `buildObservation`, `call_vet`, `schedule_health_programme`,
  `run_herd_diagnostic` and the Night tick.
- **Economic result: functional.** Feed, water, density, thermal, ration-switch,
  withdrawal, quarantine and carcass-grade consequences all reach persisted state, the
  sale gate and the ledger. All seven findings originally reported below are now
  implemented and verified: `rehome_livestock` consumes the sale gate (F-01); the
  late-sale feed-waste haircut is armed for feedlot (F-02); pen condition / ammonia /
  bedding derive from persisted manure (F-03); feedlot pens share bunk/water disease
  contact (F-04); an unweighed feedlot cannot mint a graded lot (F-05); the live-sale
  market-maturity policy naming the feedlot `not_ready` processing rule is documented
  (F-06); and `withProcessorSlotBooking` returns a coded `PROCESSOR_SLOT_FULL` refusal
  (F-07).

### Implementation status (appended 2026-12-30)

See `findings-and-fixes.md#implementation-status` for per-finding files, symbols,
regression tests and the verification commands. Regression suite:
`tests/unit/entity-readiness/animals-feedlot-cattle-consequences.test.ts`
(14 pass / 0 fail). The original audit text below is preserved as evidence.

## Run identity

| Field | Audit identity | Code authority in current tree |
|---|---|---|
| Seed | `1` (repeats `2`, `3`) | `ctx.seed` / runSeed, passed into `uniform`/`headDraw` streams |
| Ruleset | `standard` | fixed `realism_v1` (`resolveRunConfig` returns `rulesetId: 'realism_v1'`) |
| Observability | `full` | `FALLBACK_OBSERVABILITY` / `applyObservability` |
| Livestock detail | `herd` (baseline); `individual` for extra seam | `resolveLivestockDetail` defaults to `individual` |
| Perturbation | `baseline` | `perturbationProfile` in `RunConfigState` |
| Difficulty | `standard` | `FALLBACK_SHOCK_MULTIPLIER.standard = 1` |
| Stance | `pragmatist` | audit stance only |
| Horizon | 365 days; 730 for carry-over | 4 phases/day = 1,460 ticks |

Note: the audit baseline is run at livestock detail `herd` as requested. The current
engine's realism default is `individual`; the one real source seam that differs for feedlot
is the per-head animal table (`advanceHerdDetail` → `ensureIndividuals` →
`advanceAnimalsSeir`). `feedlot` is on the full-table path
(`livestock-cohorts.ts:86`, `speciesId === 'feedlot'`), so every finding holds under both,
and the individual-detail note is called out explicitly.

No fixed-seed public-dispatcher probe was authorised for this pass. All claims are
**source-verified**; no `runtime-probed` or `committed-artifact` claim is made.

## Evidence classes used

| Class | Definition | Use in this report |
|---|---|---|
| `source-verified` | Read directly from the current `src/` and `lat.md/` tree | Every material claim |
| `committed-artifact` | Read from a committed report/fixture only | none |
| `runtime-probed` | Re-run through the public dispatcher with a fixed seed | none (not authorised) |
| `historical` | Prior `prompt_results/` audit text | "Resolved since prior audit" only |

## Enterprise anchors verified

| Anchor | Current value |
|---|---|
| Catalog id | `feedlot` (units `0-60`, housing `pen`, cycle `4-6 mo`) |
| Feed / water / manure per head-day | 10 kg / 40 L / 20 kg |
| Purchase price | 120,000 c/head; `FEEDLOT_PURCHASE_WEIGHT_KG = 380` |
| Products | `graded-carcass`, `manure` |
| Housing cap | `HERD_HOUSING_CAPS.feedlot = 60`; `HERD_CAPACITY_CAPS.feedlot = 60` |
| Manure facilities | `facility_beef_confinement_barn` (CFO, 600 head), `facility_beef_open_lot` (1000 head) |
| Opening state | `LIVESTOCK` contains only `H-001` layer; feedlot must be bought via `buy_livestock` |
| Planted products | `CULL_PRODUCT_BY_SPECIES.feedlot = 'graded-carcass'` |
| Grade ladder | `prime` / `choice` / `select` / `standard` (`beefCarcassGrade`) |
| `beef_feedlot` alias | Not accepted by `buy_livestock`: `SPECIES_ID_ALIASES` maps `feeder`, `feeder_cattle`, `feedlot_cattle` → `feedlot`, but not `beef_feedlot` |

## Gate verdicts

| Gate | Verdict | One-line reason |
|---|---|---|
| 1. Triggerable and reachable | Pass | All feedlot failure inputs reach a handler and mutate state |
| 2. Immediate and stateful | Pass | First mutation is persisted intake/health/pen/disease/treatment state |
| 3. Progressive and bounded | Pass | Gain, condition, prevalence, withdrawal and mortality accrue under clamps |
| 4. Propagating | Partial | Pen-wide spread yes; cross-pen coupling only an introduction multiplier (F-04) |
| 5. Persistent | Pass | State survives tick/phase/year rollover; no silent reset |
| 6. Observable and actionable | Pass | Reserves, care, health programme, heat window, ammonia, close days, slot plan |
| 7. Recoverable at real cost | Pass | Paid ration/water/thin/manure/treat/disposal bounded and charged once |
| 8. Valued and refused correctly | Partial | Withdrawal/quarantine/grade honoured; `rehome_livestock` bypass (F-01), late-sale (F-02) |
| 9. Settled and durable | Pass | Head removal, lot provenance, receivable, ledger and NAV post once |
| 10. Repeatable and economical | Pass with caveat | Second batch reachable; pen/manure hygiene opt-in (F-03) |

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

## Coverage caveats

- No runtime probe: reachability is established from handler registration, availability
  predicates and the Night tick callers, not from a live dispatcher run.
- `feedlot` has no dedicated "mortality ledger" beyond `settleMortality`; the prompt's
  "condemned carcass" is expressed as grade downgrade (`standard` ceiling), the
  `CLINICAL_SICK` sale hold and quarantine refusal, not a separate condemned-carcass state.
- Horse-power/equipment capacity and crew sharing are audited only as they covary with
  the shared request budget and `herdChoreOvertimeCostCents`; there is no feedlot-specific
  truck or scale capacity model.
- `manureHandlingEconomics` is documented as explicitly unposted; the only posted manure
  costs are the Night `MANURE_HANDLING_CENTS_PER_HEAD_DAY` labour debit and the paid
  `remove_manure` handling debit.
- `beef_feedlot` is an audit alias only; the catalog and buy tool use `feedlot`.
