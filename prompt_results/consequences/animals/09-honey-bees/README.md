# Consequence audit — honey bees (`09-honey-bees`)

## Overall verdict

**Partially functional.** The audited source implements a strong bee consequence chain: persisted colonies with `B-<n>` ids and a high-water mark, live mite damage above a 0.5 threshold, dearth/starvation and winter-feed settlement across day 365, queen failure and requeen recovery, split and swarm gates, pollination contracts with a 25% booking-fee fallback, bloom-spray evidence from work orders, honey grading/taint/oversupply discounts, buyer standing and channel refusal, and NAV honey-grade adjustments. It does not provide a live hive-resale/disposal path beyond establish capital, and one documented projection helper has no caller. These are source-verified gaps, not runtime claims.

## Technical-support result

Technical support is **partially functional**: the `manage_bees` public tool, `manageApiaryContracts`, the apiary Night system and `get_apiary_quality` provide reachable starts, mutations and readouts for every named bee consequence. Missing resale/disposition and a helper-only projection prevent full-gate passage; no harness fault is implied.

## Economic result

Economic viability is **not verifiable from a source-only audit**. Source arithmetic proves that mite load, starvation, queenlessness, taint and grade C/processing honey reduce health/population and sale price, and that pollination fees, feed/treatment costs and honey carryover post through the ledger into `computeNav`. It cannot prove dispatched-run cash, NAV or profitability on any seed. No dispatcher probe was authorized or run.

## Run identity

- Seeds: `1`, `2`, `3` (recorded identity only; not replayed).
- Ruleset: `standard`; `realism_v1` only where bloom/weather seams need extra resolution (not required for the cited standard path).
- Opening scenario/detail: full observability, `herd` livestock detail, baseline perturbation, standard difficulty, pragmatist stance; apiary colonies established through `manage_bees`.
- Horizon: 365 days; 730 days noted for winter survival/carry-over assertions.
- Runtime: **not re-probed** — no dispatcher probe, tests, lint, typecheck, `lat check`, full check chain or providers.

## Evidence classes

- **source-verified** — claim traced to a real exported symbol and caller in current `src/`.
- **committed-artifact** — shipped catalog text, not executed.
- **historical** — prior report or plan text; lead only.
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
| 7 Recoverable at real cost | Fully functional | [gate-07](gate-07-recoverable-at-real-cost.md) |
| 8 Valued and refused correctly | Fully functional | [gate-08](gate-08-valued-and-refused-correctly.md) |
| 9 Settled and durable | Fully functional | [gate-09](gate-09-settled-and-durable.md) |
| 10 Repeatable and economical | Partially functional | [gate-10](gate-10-repeatable-and-economical.md) |

## Supporting documents

- [Causal-chain matrix](causal-chain-matrix.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Coverage caveats

- Scope is bee colonies, honey and pollination plus coupled crops, spray work orders, buyers and neighbours; general crop, finance and weather systems are out of scope except where a cited symbol couples.
- `bees` is established only through `manage_bees action=establish`; colony `B-<n>` ids and high-water marks come from persisted state, not from the prompt or catalog.
- `apiary-supply` ids (`sugar-syrup`, `mite-treatment`) are catalog supplies, not saleable products; `honey_extracted` and `pollination` are the only products.
- `apiaryObservationProjection` is helper-only and `wildfire_smoke` supplies a smoke index; neither proves a live fire/spill mutation (BE-02, BE-03).
- No runtime probe was run, so every verdict describes source capability, not an observed season.
