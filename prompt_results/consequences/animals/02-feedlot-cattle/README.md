# Consequence audit — feedlot cattle (`02-feedlot-cattle`)

## Overall verdict

**Partially functional.** The audited `src/` implements a live feedlot chain: `SPECIES_RATIONS`/`evaluateRation` and `rationSwitchPenalty` price incomplete mixes and abrupt phase changes, `assessBunkSpace`/`sizeWater` constrain intake, `stockWaterOutage` gates water work, `heatIntakeFactor`/`mitigateThermalLoad` price thermal load, `penConditionBand` reflects bedding, density reaches `overstockingMortalityUplift` and `herdWelfare`, nightly `advanceHerdDisease` (plus `advanceAnimalsSeir` at finer detail) spreads respiratory disease, and `beefCarcassGradeForHerd` plus `processorDeliveryAcceptance` downgrade or refuse a sick, thin or withdrawn load. It does not implement a posted, charged manure-removal cycle (`manureHandlingEconomics` is pure and unposted), has no animal-fire consequence, hides the live `processor_queue` action from the advertised enum, and leaves the compounding disposal clock disabled under `standard`. All verdicts are source-derived; no runtime was probed.

## Technical-support result

Technical support is **partially functional**: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs` → `invokeTool` reaches `buy_livestock`, `manage_livestock`, `manage_herd_work`, `manage_predation` and `send_to_processing`, and the Night chain writes persisted health, weight, disease and pen state. The missing seams above are source-verified gaps, not harness crashes.

## Economic result

Economic viability is **not verifiable from a source-only audit**. Source arithmetic proves a ration gap lowers grade, a density penalty lowers welfare, a miss withdrawal blocks processing and a refused load posts no cash. It cannot prove any seed's profitability or that a second batch terminates cleanly in a dispatched run.

## Run identity

- Seeds: `1`, `2`, `3` recorded as identity only; not replayed.
- Ruleset: `standard`; `realism_v1` relevant only to `advanceDisposalCompounding` and zoned `penManureZoneSpread`.
- Opening scenario/detail: full observability, `herd` livestock detail, baseline perturbation, standard difficulty, pragmatist stance. Opening `LIVESTOCK` contains only `H-001` layer, so a `feedlot` herd must be bought via `buy_livestock` and its generated `herd.id` recorded (audit alias `beef_feedlot` is not a catalog id).
- Horizon: 365 days; 730 days for next-batch carry-over.
- Runtime: **not re-probed** — no dispatcher probe, tests, lint, typecheck, `lat check`, full check chain or providers.

## Evidence classes

- **source-verified** — claim traced to an actual exported symbol and live caller in current `src/`.
- **committed-artifact** — catalog values and constants read from shipped files without execution.
- **historical** — prior report text; none used as current proof.
- **runtime-probed** — none. Advisory growth projections are never credited as settlement.

## Gate verdicts

| Gate | Verdict | Document |
|---|---|---|
| 1 Triggerable and reachable | Fully functional | [gate-01](gate-01-triggerable-and-reachable.md) |
| 2 Immediate and stateful | Fully functional | [gate-02](gate-02-immediate-and-stateful.md) |
| 3 Progressive and bounded | Fully functional | [gate-03](gate-03-progressive-and-bounded.md) |
| 4 Propagating | Partially functional | [gate-04](gate-04-propagating.md) |
| 5 Persistent | Fully functional | [gate-05](gate-05-persistent.md) |
| 6 Observable and actionable | Partially functional | [gate-06](gate-06-observable-and-actionable.md) |
| 7 Recoverable at real cost | Partially functional | [gate-07](gate-07-recoverable-at-real-cost.md) |
| 8 Valued and refused correctly | Fully functional | [gate-08](gate-08-valued-and-refused-correctly.md) |
| 9 Settled and durable | Fully functional | [gate-09](gate-09-settled-and-durable.md) |
| 10 Repeatable and economical | Partially functional | [gate-10](gate-10-repeatable-and-economical.md) |

## Supporting documents

- [Causal-chain matrix](causal-chain-matrix.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)
