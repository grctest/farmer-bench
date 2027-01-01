# Consequence audit — broilers

Audit of the `broiler` enterprise for `prompts/consequences/animals/05-broilers.md`.
Derived source-first from the tree at `.git/refs/heads/main` =
`412ab859d65ce51726a7d079937577f6f7ede4d6` on 2026-12-29.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeat seeds `2`, `3`) |
| Ruleset | `standard` |
| Observability | `full` |
| Livestock detail | `herd` (the fixed default; `cohort`/`individual` are not assumed) |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days (`730` for batch carry-over and the year-boundary rows) |
| Ruleset note | `realism_v1` is referenced only for the natural HPAI draw (F-05) |
| Runtime probe | **none** — not authorized, not executed |

Per-bird claims above `SENTINEL_SAMPLE_CAP` (`250`) are explicitly bounded: a
2,500-bird broiler batch at `herd` detail is aggregate, and even at `individual`
detail only 250 sentinels carry per-bird truth (`livestock-cohorts.ts`).

## Overall verdict

**Fully functional (implemented and verified after the audit).** Every finding in
this report is now implemented and covered by the regression suite
`tests/unit/entity-readiness/animals-broiler-consequences.test.ts`; see the
Implementation status table at the bottom of
[findings-and-fixes.md](findings-and-fixes.md).

- **Technical support: strong.** Every trigger named by the prompt reaches
  persisted state through a public tool or the live Night tick. Verified in the
  current tree: density (`HERD_HOUSING_CAPS`, `herdWelfare` space score,
  `advanceHerdForTick` crowding), litter decay (`advanceSpeciesChoresNight` →
  `litterConditionPct`, health debit `< 40 %`), brooder temperature
  (`assessBrooder`, `herdDiscipline`, `advanceSpeciesChoresNight`), heat intake
  (`heatFactorForHerd`/`heatIntakeFactor`, `thermalReserveForHerd`), phase
  rations (`BROILER_PHASES`, `broilerPhaseForAge`, `evaluateRation`,
  `rationSwitchPenalty`), water (`sizeWater`, `herdSufficiency`,
  `dailyMortality`), disease (`advanceHerdDisease` + `withinHerdPrevalencePct`),
  mortality (`settleMortality`), growth/FCR (`weightAtAgeKg`,
  `feedConversionAtWeight`, persisted `batchFeedKg`/`batchGainKg`), grading/refusal
  (`meatChickenGrade`, `livestockSaleGate`, `processorDeliveryAcceptance`,
  `BROILER_MIN_MARKET_DAYS`, `BROILER_LATE_SALE_AFTER_DAYS`,
  `applyLateSaleDiscountCents`), disposal (`disposalCompoundCharge`,
  `advanceDisposalCompounding`), fire/spill (`registerHerdIncident`), and NAV
  (`computeNav`, `forcedLiquidationNav`). The HPAI report/standstill/depopulation
  chain is state-gated and indemnity-priced at 50 %.
- **Economic result: functional and regression-verified.** The seams the original
  audit flagged are now enforced:
  - the feed-conversion leg of `meatChickenGrade` reads the persisted observed
    batch FCR (`batchFeedKg / batchGainKg`) written by the live tick, so a
    phase-mismatched or heat-stunted broiler batch grades `B`/`C` (F-02);
  - "ammonia-laden litter" is now priced by `ammoniaPpmForHerd` from the poultry
    `speciesDetail.litterConditionPct` written by `manage_litter` (F-01) and is
    published in poultry observations;
  - `rehome_livestock` routes through `liveHeadSaleGateBlock`, so a quarantined,
    withdrawn or clinically sick broiler cannot leave via an ownership transfer
    (F-03);
  - the `mortality_pickup` chore now records the `dispose` care task, stamps the
    death movement disposed and retires dead individuals, clearing the disposal
    clock and the deadstock sale gate (F-07).
  - Confined flocks sharing a `housingId` now couple through shared-water contact
    (F-06); the natural HPAI draw is gated on the resolved `realism_v1` run config
    (F-05); `settleMortality` receives live crowding/thermal/disease/age inputs
    (F-08); `report_disease` accepts an explicit `sourceAnimal` count for a
    non-reportable pathogen as a deterministic single-bird infection seam (F-10).

The audit findings remain recorded with exact fixes and positive/negative
regressions in [findings-and-fixes.md](findings-and-fixes.md).

## Evidence classes

- **source-verified** — the bulk of this report: exact file, symbol and caller
  chain read in the current tree.
- **committed-artifact** — the catalog (`animals.json` broiler row, manure
  facility row), `prompts/...`, `lat.md/` and `CHANGELOG.md`.
- **runtime-probed** — **none**. No fixed-seed dispatcher probe was authorized, so
  no runtime claim is made.
- **historical** — prior `prompt_results/` content (overwritten by this pass) and
  `CHANGELOG.md` notes; used only as leads, never as proof.

## Coverage caveats

- Per-bird claims above `SENTINEL_SAMPLE_CAP` (`250`) are bounded; a 2,500-bird
  batch at `herd` detail is aggregate.
- No test, lint, typecheck, `lat check` or provider run was executed by the
  original audit pass (prompt §1.5). Post-audit implementation verification ran the
  targeted broiler regression suite and typecheck; see
  [verification.md](verification.md).
- Opening `LIVESTOCK` is only `H-001` (a layer flock): a broiler batch must be
  established with `buy_livestock` (and, if opted in, `manage_poultry`
  register/set_eggs/place). Generated herd/batch ids are recorded in the matrix.
- Infection enters via the Night draw in `advanceHerdDisease`, an operator
  `report_disease` standstill on an already-notifiable outbreak, or (implemented
  for F-10) `report_disease` with an explicit `sourceAnimal` count on a
  non-reportable pathogen to seed `min(head, sourceAnimal) / head` prevalence.
- `withProcessorSlotBooking` now refuses a booking that would exceed the day's
  capacity with `PROCESSOR_SLOT_FULL` (F-09), and both the slot pre-check and
  settlement gate guard head removal; `processorDeliverySlots`
  (`NO_DELIVERY_SLOT`) and `processorDeliveryAcceptance` (`processor capacity
  booked`) remain the public refusal shapes.
- `manage_livestock action=sell` and `manage_livestock action=auction` pass
  `allowImmatureLiveSale: true` by design, so a broiler below
  `BROILER_MIN_MARKET_DAYS` can still leave live (weighted by current weight);
  `cull_livestock` shares that live-head gate. Neither path bypasses disease,
  quarantine, withdrawal, standstill, certificate or deadstock gates.
- `ammoniaPpmForHerd`'s health debit is only reached inside the
  `herdUnderManagement` branch of `herdDiscipline`; the poultry litter chore
  (`care`/`speciesDetail`) is what enables that branch (noted under F-01).

## Report contents

- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md) … [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
