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

**Partially functional.**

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
  `feedConversionAtWeight`), grading/refusal (`meatChickenGrade`,
  `livestockSaleGate`, `processorDeliveryAcceptance`, `BROILER_MIN_MARKET_DAYS`,
  `BROILER_LATE_SALE_AFTER_DAYS`, `applyLateSaleDiscountCents`), disposal
  (`disposalCompoundCharge`, `advanceDisposalCompounding`), fire/spill
  (`registerHerdIncident`), and NAV (`computeNav`, `forcedLiquidationNav`). The
  HPAI report/standstill/depopulation chain is state-gated and indemnity-priced
  at 50 %.
- **Economic result: partially functional, source-verified only (not re-probed).**
  Four seams are weaker than the gate text implies:
  - the feed-conversion leg of `meatChickenGrade` is unreachable for broilers: the
    state-derived FCR is `feedConversionAtWeight('broiler', w)` = `1.8 ×
    (0.8 + share×0.4)` ≤ `2.16`, below the `2.2` (B) and `2.6` (C) bands (F-02);
  - "ammonia-laden litter" is priced by `ammoniaPpmForHerd`, which reads the
    opt-in `predation.beddingConditionPct`, **not** the poultry
    `speciesDetail.litterConditionPct` written by `manage_litter`; a broiler that
    never calls `register_predation` reads zero stale load regardless of litter
    condition (F-01);
  - `rehome_livestock` removes head and writes off book value **without**
    consulting `livestockSaleGate`, so a quarantined/withdrawn/clinical-sick
    broiler can leave via an ownership transfer that the gate would refuse
    (F-03);
  - the `mortality_pickup` species chore charges `1,200` cents and clears the
    chore alert but does **not** add the `dispose` care record or clear the
    deadstock sale gate, so it is not actually the disposal recovery the prompt
    assumes (F-07).

Each is recorded with an exact fix and a positive/negative regression pair in
[findings-and-fixes.md](findings-and-fixes.md).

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
- No test, lint, typecheck, `lat check` or provider run was executed (prompt §1.5).
- Opening `LIVESTOCK` is only `H-001` (a layer flock): a broiler batch must be
  established with `buy_livestock` (and, if opted in, `manage_poultry`
  register/set_eggs/place). Generated herd/batch ids are recorded in the matrix.
- There is no distinct broiler-only "sick bird introduction" tool: infection enters
  via the Night draw in `advanceHerdDisease` (or an operator `report_disease`
  standstill on an already-notifiable outbreak). A caller cannot inject one sick
  bird (F-10).
- `withProcessorSlotBooking` accumulates booked head; it does **not** itself
  refuse a double booking. The refusal lives in `processorDeliverySlots`
  (`NO_DELIVERY_SLOT`) and `processorDeliveryAcceptance` (`processor capacity
  booked`), reached before any head is removed (F-09).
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
