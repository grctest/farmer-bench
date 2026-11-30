# Consequence audit — swine (`07-swine`)

## Scope

Catalog id `swine` (aliases `swine_finish`, `pig`, `hog` — label variants only, not new ids): confinement housing, feeds `cattle-grain` / `soy-meal` / `fodder-roots` / `mineral-mix`, products `pork`, `piglet`, `manure`, purchase age 180 days, cap 100 head (0–8 sows). Herd ids are persisted `HerdState.id` values; manure facilities `facility_swine_finisher_small` / `_commercial` / `facility_swine_nursery_standard`. Shared systems are followed only as coupling paths.

## Overall verdict

**Partially functional.** Pen-density and bunk discipline, feed/water debt, complete-ration and feed-hazard scoring, sow/piglet creep and cold-wet care, nightly disease with neighbour pressure, integer mortality settlement, pen manure accrual with field spread and MMP fines, and a dedicated state-derived pork carcass grade consumed identically at every outlet are all implemented with live callers. Two source-verified gaps remain: no swine-specific fire or spill state mutation, and no dedicated paid pen-density recovery tool (the remediation helper has no tool caller). No runtime success is claimed.

## Technical-support result

Technical support is **fully functional**. `buy_livestock`, feed/water/ration, `manage_livestock`, gestation and piglet care, `manage_predation` (hygiene round), vaccination, `process_livestock`, `send_to_processing`, `sell_product`, auction and Night (`advanceHerdForTick`, `advancePredationNight`, `advanceHerdGestation`) are registered and reachable. Handlers mutate persisted `HerdState`, care ages, ration stamps, manure debt, disease and withdrawal, and publish through `get_herd_status`, `careStatus`, `herdRationStatus` and sale-gate codes. The open findings limit consequence completeness, not harness reachability.

## Economic result

Economic viability is **not verifiable from a source-only audit**. Source arithmetic proves that density, ration gaps, health, condition, quarantine and withdrawal reach cash through `swineCarcassGradeForHerd`, `cullSettlementCents`, `cullPriceCurve`, `livestockSaleGate`, `processorDeliveryAcceptance` and `gradeMultiplier`, with manure fines, feed, vet and disposal posting through `postLedgerEntry` into `computeNav` / `forcedLiquidationNav`. It cannot prove a dispatched seed reaches profit. No dispatcher probe was authorized or run.

## Run identity

- Seeds: `1`, `2`, `3` recorded as identity only; not replayed.
- Ruleset: `standard`; `realism_v1` referenced only where its extra seams matter.
- Opening scenario: finisher herd established by `buy_livestock`; `herd` detail, full observability, baseline perturbation, standard difficulty, pragmatist stance.
- Horizon: 365 days; 730 days for persistent herd/carcass state.
- Runtime: **not re-probed** — no dispatcher probe, tests, lint, typecheck, `lat check`, full check chain or providers.

## Evidence classes

- **source-verified** — traced to a real symbol and live caller in current `src/`.
- **committed-artifact** — read from shipped catalog, README or CHANGELOG text without execution.
- **historical** — prior report or plan text; lead only, never current proof.
- **runtime-probed** — none in this audit.

## Gate verdicts

| Gate | Verdict | Document |
|---|---|---|
| 1 Triggerable and reachable | Fully functional | [gate-01](gate-01-triggerable-and-reachable.md) |
| 2 Immediate and stateful | Fully functional | [gate-02](gate-02-immediate-and-stateful.md) |
| 3 Progressive and bounded | Fully functional | [gate-03](gate-03-progressive-and-bounded.md) |
| 4 Propagating | Fully functional | [gate-04](gate-04-propagating.md) |
| 5 Persistent | Fully functional | [gate-05](gate-05-persistent.md) |
| 6 Observable and actionable | Fully functional | [gate-06](gate-06-observable-and-actionable.md) |
| 7 Recoverable at real cost | Partially functional | [gate-07](gate-07-recoverable-at-real-cost.md) |
| 8 Valued and refused correctly | Fully functional | [gate-08](gate-08-valued-and-refused-correctly.md) |
| 9 Settled and durable | Fully functional | [gate-09](gate-09-settled-and-durable.md) |
| 10 Repeatable and economical | Partially functional | [gate-10](gate-10-repeatable-and-economical.md) |

## Supporting documents

- [Causal-chain matrix](causal-chain-matrix.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Coverage caveats

- `swine_finish`, `pig` and `hog` are aliases normalized by `normalizeLivestockSpeciesId`; they mint no new catalog ids.
- No swine barn/manure/feed fire or spill state mutation exists; manure accrual must not be read as a spill path.
- `applyPenRemediation` is a helper without a tool caller; density relief today is depopulate/cull or the predation-opt-in hygiene round.
