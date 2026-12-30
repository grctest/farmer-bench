# Stage 12 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day cow-calf year from acquisition through hay/mineral,
water, pasture, vet, routines, calf and cull sales, manure and receivables to
NAV; repeat a second cycle (gestation, interval, replacement, genetics memory);
prove guard paths fail safely.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Tick engine | `tick.ts#runTick` advances the clock, runs each `TickSystem` (including `createLivestockSystem`), then asserts summary invariants and (default) `assertStateInvariants`. | source-verified |
| Observation | `observe.ts#buildObservation` assembles the herd detail, climate/THI, colostrum, withdrawal, cull class and alerts (`observe-alerts.ts`). | source-verified |
| Ledger | `ledger.ts#postLedgerEntry` posts purchase, feed, vet, procedure and sale entries; `accountBalanceCents('cash')` reconciles to `finance.cashCents`. | source-verified |
| Scoring | `scoring.ts#scoreFarmRun` computes holding and forced-liquidation NAV from the opening and terminal states; `livestockNavValueCents` and `totalWeanedHeadPremiumCents` include herd value, weaned premium and lots. | source-verified |
| Invariants | `state/invariants.ts#assertStateInvariants` runs the per-domain checks including `assertLivestock`, `assertManureStorageState`, `assertInventorySeams`. | source-verified |
| Gestation durability | `HerdState.breeding` (status, daysBred, species) persists on the herd; a second breeding cycle reuses the same fields. | source-verified |
| Genetics memory | Sire records and offspring EPDs are appended to `state.genetics.records` (bounded `GENETICS_LEDGER_CAP = 400`), persisting across years. | source-verified |
| Guard paths | Out-of-range herd (`HOUSING_CAP_EXCEEDED`/`BATCH_BELOW_MINIMUM`), unfunded (`INSUFFICIENT_FUNDS`), early breeding (`BREEDING_NOT_READY`), missed colostrum (window closed), dystocia, open-cow cull (`open_cow`), withdrawal sale (`WITHDRAWAL_BLOCKED`) all source-verified; the early-breeding and rebreeding guards are undermined by F-03/F-04. | source-verified |
| Replacement rate 0.15 | `SPECIES_GROWTH_CURVES.beef_cow_calf.replacementRate = 0.15` and `DEFAULT_REPLACEMENT_RATES.beef = 0.15`; `replacementRate` is advisory (projection) rather than a live cull driver. | source-verified |

## Caveats

- **C-F2 remains open:** no fixed-seed dispatcher probe was run, so there is no
  runtime proof that a cow bought/bred early enough actually calves inside a
  365-day run. Source arithmetic shows the 283-day gestation leaves ~82 days of
  slack and crosses three ~91-day phases, and no gate forces a next-year calving
  — but that is not a runtime result.
- **Economic result is not probed.** No seed/ruleset/opening-scenario/horizon was
  fixed and no 365-day run was executed. No herd profitability claim is made
  from the scripted reference or from one seed.

## Evidence matrix

| Gate | Result | Class |
|---|---|---|
| Exposed (all core tools) | pass | source-verified |
| Reachable (cash, caps, enabling tools) | pass | source-verified |
| Executed (tick, handlers, ledger) | wired | source-verified |
| Effective (NAV, grade, inspection) | pass by source | source-verified |
| Observable / recoverable (alerts, codes, enabling tools) | pass with F-01/F-02 gaps | source-verified |
| Settled / durable (invariants each tick; year boundary) | pass by source | source-verified |
| Repeatable / economical | **not probed** | — |

**Stage outcome:** source-verified for structure; repeatability and economics
not verified.

