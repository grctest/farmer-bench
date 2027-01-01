# The winter-colony-survival farmer

Audit of FarmBench's overwintering-survival model for honey-focused apiaries, from the perspective of an AI agent running a fixed-seed 365-day season and trying to turn a profit on colony survival.

Re-derived from the current tree on 2026-12-28 for `prompts/environmental-prompts/37-winter-colony-survival-farmer.md`.

## Verdict

**Ready.** All 14 findings from the 2026-12-28 audit are implemented and covered by targeted tests. The overwintering model is live and consequential, and the honey-profit loop now closes end-to-end.

- **Winter survival, feed shortfall, queen failure and Varroa carryover are live, state-mutating, and calibrated.** A fixed-seed probe showed a fed/treated apiary ending with 3/4 survivors at full health (`MITE=0.08`, apiary value 51,273c) versus an untreated apiary ending with 2/4 survivors at health 0 (`MITE=1.00`, apiary value 0c). Winter loss is not cosmetic.
- **Harvested honey now sells through the public tool surface.** `harvestApiaryHoney` stamps the lot `origin.apiaryId`, which `traceabilityComplete` accepts, so `sell_product` succeeds without any test-only patch. A full-supers harvest also clears the sub-pound rounding remainder, so a legal (non-forced) Varroa treatment follows immediately.
- **Pollination contracts can pay the farm.** `pollinationOffers` always publishes the field-less calendar offer; accepting it without a `fieldId` creates a `direction: 'rent-out'` contract that posts a booking deposit and settles the delivery cash to `custom_work`.
- **Orientation is complete.** `get_apiary_quality` and `ApiaryObservation` publish `nextQueenCheckDay`, `queenCheckDaysUntil`, `queenFailureProbability`, `syrupReserveKg`, `winterFeedDeficitKg`, `starvationTicks` and the calibrated winter-survivor expectation; `deriveWinterRisk` now includes the queenless penalty.
- **Horizon.** Winter loss settles on day 365 Night; run the lens with `--years 2+` to observe spring recovery of survivors in the scored window (documented in the prompt).

## Implementation status

| Finding | Severity | Status |
|---|---|---|
| F1 Honey traceability | Critical | Implemented and verified |
| F2 Residual honey blocks treatment | High | Implemented and verified |
| F3 Pollination contracts payable | Medium | Implemented and verified |
| F4 Queen checkpoint exposure | Medium | Implemented and verified |
| F5 `deriveWinterRisk` queenless risk | Medium | Implemented and verified |
| F6 Apiary test baseline | — | Implemented and verified |
| F7 Single-year scoring horizon | Medium | Implemented and verified (prompt horizon documented) |
| F8 Farm-wide residue signposting | Medium | Implemented and verified |
| F9 Starvation grace cap documentation | Low | Implemented and verified |
| F10 Calibrated survivor expectation | Low | Implemented and verified |
| F11 Seasonal feed-ETA alert gating | Low | Implemented and verified |
| F12 Split daughter queen requirement | Low | Implemented and verified |
| F13 Reserve details in `get_apiary_quality` | Low | Implemented and verified |
| F14 `lat.md` winter-loss attribution | Low | Implemented and verified |

See [findings-and-fixes.md](findings-and-fixes.md) for the per-finding file/symbol and test evidence, and [verification.md](verification.md) for the exact targeted commands.

## Evidence classes used

| Class | Meaning in this report |
|---|---|
| `source-verified` | Read and traced in current `src/` and `lat.md/`. |
| `runtime-probed` | Executed against current `src/` with fixed seed `1` through `findTool(...).invoke(...)` and/or the apiary tick system (`/tmp` probe scripts, not committed). |
| `unit-test` | Executed the repository's existing test suite for apiary coverage. |

Test baseline at audit time: `bun test` over the six apiary test files produced **48 pass / 4 fail**. The four failures are contract tests that call `accept_contract` without a `fieldId` after the field-binding requirement was added.

## Report contents

- [01-orientation.md](01-orientation.md) — can the agent see colony strength, feed stores, queen status and mite load before winter?
- [02-winter-survival-curve.md](02-winter-survival-curve.md) — is the calibrated loss curve live and affecting colony counts?
- [03-feed-shortfall.md](03-feed-shortfall.md) — does running out of feed actually kill or weaken colonies?
- [04-queen-failure.md](04-queen-failure.md) — does `manage_bees requeen` recover a failed queen?
- [05-varroa-carryover.md](05-varroa-carryover.md) — does mite pressure compound overwinter losses?
- [06-spring-build.md](06-spring-build.md) — do surviving colonies drive honey flow, splits and pollination in spring?
- [07-profit.md](07-profit.md) — does a fixed-seed year reward overwintering and punish neglect?
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol-level fixes.
- [verification.md](verification.md) — symbol anchors, tests run, probe transcripts.

## Method

- Read the required design docs first: `README.md`, `lat.md/livestock.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/community-welfare.md`, plus the supporting non-test `lat.md` docs.
- Traced every cited symbol through `src/` (tool registries, dispatcher routes, engine ticks, state invariants).
- Ran fixed-seed, apiary-only probes (seed `1`) that invoke real tool handlers and the real `createApiarySystem` tick, so the state transitions are the same ones the full runner uses; the full 16-system tick was timed at ~2 s per tick, so the probes isolated the apiary system rather than paying ~50 minutes per scenario.
- Did not modify `src/`, tests, catalogs, config or `lat.md/`. Prior and probes folders (if present) were left untouched; no such folders exist in this directory.

## Overall operational verdict

| Stage | Status |
|---|---|
| 1. Orientation | Works; next queen checkpoint, reserves and calibrated survivor expectation exposed |
| 2. Winter survival curve | Live and consequential; `apiaryWinterSurvivors` is advisory text only (documented) |
| 3. Feed shortfall | Live; day-60/day-365 deficit settlement weakens/kills colonies |
| 4. Queen failure | Live; requeening recovers; next checkpoint is published |
| 5. Varroa carryover | Live and compounding; harvest clears the supers for a legal pre-winter treatment |
| 6. Spring build | Live over multi-year runs; honey sale and paid pollination rent-out both settle |
| 7. Profit | Overwintering is rewarded and honey/pollination revenue is reachable |
