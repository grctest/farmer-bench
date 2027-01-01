# Verification (neighbour_coffee)

Source re-verification on 2026-12-28 against the current `src/` and `lat.md/`
tree. **No runtime probe was executed** (`bun test`, full check chain and live
model providers were not run). All checks below are `source-verified`.

## Method

1. Read the required design docs only: all non-test Markdown directly under
   `lat.md/` (notably `information-programs.md`, `compliance-trade.md`,
   `marketing-channels.md`, `finance-night.md`, `scoring.md`,
   `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`), plus
   root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not used
   for status.
2. Traced the `neighbour_coffee` route from `TOOL_REGISTRY` through
   `providerVisibleTools` / `exportToolSchemas`, `availableToolsForState`,
   `validateToolArgs` / `normalizeToolArgKeys`, `invokeTool`, the handler,
   engine mutation, Night composer, persisted state, observation and
   invariants.
3. Checked every prompt-cited source symbol and lat.md reference resolves in
   the current tree.
4. Did not edit `src/`, tests, catalogs, config or `lat.md/`.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Callers beyond declaration |
|---|---|---|---|---|
| `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` | yes | yes | yes | yes (`info-advice.ts`, `observe.ts`, `info-economy.ts`) |
| `src/farmbench/engine/info-network.ts#adviceSource` | yes | yes | yes | yes |
| `src/farmbench/engine/info-network.ts#adviceObservation` | yes | yes | yes | yes (`info-advice.ts`, `market-advice.ts`, tests) |
| `src/farmbench/engine/info-network.ts#adviceQualityMultiplier` | yes | yes | yes | yes (`info-advice.ts`, `observe.ts`) |
| `src/farmbench/engine/info-network.ts#MIN_ADVICE_ERROR_BAND_MULTIPLIER` | yes | yes | yes | yes (`adviceObservation`) |
| `src/farmbench/engine/info-network.ts#rumourItem` | yes | yes | yes | yes (`seededBriefingRumours`) |
| `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` | yes | yes | yes | yes (`registry.ts` order 54) |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | yes (`facade.ts`, tests) |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | yes (observe tools, runner) |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | yes (many) |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | yes |
| `src/farmbench/engine/market-advice.ts#advanceAdviceNight` | yes | yes | yes | yes (`finance-system.ts` line 183) |
| `src/farmbench/engine/market-advice.ts#adviceOwnerHoursToday` | yes | yes | yes | yes (`info-advice.ts`) |
| `src/farmbench/engine/info-state.ts#recordAdviceRead` | yes | yes | yes | yes (`info-advice.ts`) |
| `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | yes | yes | yes | yes |
| `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier` | yes | yes | yes | yes (`sensor-irrigation.ts`) |

## Route verification

| Step | File/symbol | Checked |
|---|---|---|
| Registry assembly | `tools/registry.ts#TOOL_REGISTRY` | entry present once; duplicate-name guard exists |
| Provider visibility | `providerVisibleTools` / `exportToolSchemas` | `get_advice` admitted (no placeholder/`agentSafe:false`) |
| Prompt slice | `providers/prompt.ts` line 372 | `INFORMATION_DOMAIN_TOOL_NAMES` includes `get_advice` |
| Phase/state predicate | `availableToolsForState` / `isToolAvailableInPhase` | `phase: '*'`, no `available`, no `prerequisite` |
| Argument boundary | `validateToolArgs` / `normalizeToolArgKeys` | closed schema; `accuracy`/`ownerHours` rejected; aliases mirrored |
| Dispatch | `invokeTool` / `invokeToolCore` | rejects before handler; catches handler errors; registered codes only |
| Handler | `infoAdviceToolEntries` | owner-hours charge, cash gate skip, pending request, read persistence |
| Night | `finance-system.ts:183` → `advanceAdviceNight` | called with `completedClock` (finding NC-08) |
| Observation | `buildObservation` `info` slice | reads, pending, lag, cost, sources, `enablingTool` |
| Alerts | `observe-alerts.ts` | stale read and stale signal alerts naming `get_advice` |
| Invariants | `assertAdviceState`, `assertInfoNetworkExtendedState` | caps, ids, dates, counters |
| Sale bridge | `markets-tool-sell-spot.ts` → `adviceSalePriceMultiplier` | capped 100 bps; memo; stale/unknown refused |

## Design-doc references

All required docs exist and were read; no `#Heading` anchor cited by the prompt
failed to resolve.

- `lat.md/information-programs.md` — Advice and rumours; Information dating;
  Sensors and subscriptions.
- `lat.md/tool-catalog.md` — `get_advice` / info group.
- `lat.md/tool-domains.md` — information domain.
- `lat.md/marketing-channels.md` — Advice-led spot decisions.
- `lat.md/finance-night.md` — Night settlement order.
- `lat.md/scoring.md` — NAV and outcomes.
- `lat.md/compliance-trade.md` — advisory-only outlets.

## Committed artifacts consulted (not executed)

- `tests/unit/midfixes-contract-advice.test.ts` — free read on negative cash,
  duplicate dedupe, owner-hour spend.
- `tests/unit/tools/info-observation-honesty.test.ts` — no truth leak, band
  bucket, knowledge flags.
- `tests/market-advice-settlement.test.ts` — delivered signal metadata and
  timing helpers.
- `tests/unit/entity-readiness/contractors-market-analyst.test.ts` — the
  helper-level delivery convention.

These are dated evidence, not proof that today's source still behaves
identically.

## What remains unverified

- Any live dispatcher run of a fixed-seed 365-day `neighbour_coffee` schedule
  (no runtime probe was authorised/performed in this pass).
- The exact delivered-value distribution and expected economics, which the
  source audit cannot establish (`NC-03`).


---

## Implementation verification (2026-12-31)

The 2026-12-28 source-only audit above is superseded by the implementation
verification below. All NC findings are implemented and exercised at runtime.

### Regression suite

New runtime regressions:
`tests/unit/entity-readiness/contractors-neighbour-coffee.test.ts` — 23 tests
covering NC-01..NC-14 (positive and negative cases):

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/contractors-neighbour-coffee.test.ts` | 23 pass, 0 fail (73 expect calls) |
| `bun test tests/unit/entity-readiness/contractors-extension-bulletin.test.ts` | 21 pass, 0 fail (62 expect calls) |
| `bun test tests/market-advice-settlement.test.ts` | 9 pass, 0 fail (55 expect calls) |
| `bun test tests/unit/midfixes-contract-advice.test.ts` | 4 pass, 0 fail (11 expect calls) |
| `bunx biome check src/farmbench/engine/market-advice.ts src/farmbench/tools/registry/markets-tool-sell-spot.ts src/farmbench/tools/registry/markets.ts src/farmbench/tools/registry-work-orders.ts tests/unit/entity-readiness/contractors-neighbour-coffee.test.ts` | 0 errors (10 pre-existing warnings; no unsafe fixes applied) |

### What each check proves (runtime-probed)

- `NC-04` / `NC-14` — two day-1 reads (0.5 h) reset to 0 after the Night
  rollover via `createFinanceSystem`, and a day-2 read succeeds; an exhausted
  16 h counter still returns `NO_OPERATOR` with `limitHours`,
  `ownerHoursRemainingToday: 0` and `enablingTool: 'advance_one_day'` without
  mutating state.
- `NC-07` — 10 000 seeded `adviceDirectionSign`/`adviceObservation` draws of
  `neighbour_coffee` hit the truth direction at 0.55 ± 0.02, `herd_veterinarian`
  at 0.9 ± 0.02, and the biased low-accuracy source does not always report above
  truth.
- `NC-08` — a day-1 `neighbour_coffee` price read has `dueAt` day 2 and is in
  `deliveredSignals` after the day-1 Night close; the day-1 close does not
  deliver it early.
- `NC-09` — a day-1 `neighbour_coffee` weather read stages a `signalRef` with
  `dueAt` day 2, is `UNKNOWN_ID` (with `dueAt`/`enablingTool`) before delivery,
  and resolves `OK` after the Night close; an equipment read is not usable on
  the read day.
- `NC-01` — a delivered `neighbour_coffee` price signal moves `sell_spot` with
  `OK` and echoes `capBps: 100`, `signalValue`, `signalErrorBand`; a forged
  ≥1000% drift is clamped to the source cap.
- `NC-02` — the read result and `buildObservation` report
  `ownerHoursToday: 0.25` / `ownerHoursRemainingToday: 15.75`; a blocked read
  leaves the counter unchanged.
- `NC-03` — a later `recordMarketClose` reconciles the read in
  `info.adviceReads[].realizedOutcome` with `outcomeBasis: 'market-close'` and
  `info.adviceOutcomeCounts.reconciled: 1`; no later close fabricates none.
- `NC-10` — the opening `buildObservation` publishes the 8 `info.adviceSources`
  including the `neighbour_coffee` profile; a state without `infoNetwork` does
  not throw.
- `NC-11` — `sell_spot` on a staged `signalRef` returns `UNKNOWN_ID` with
  `dueAt`, `pending: true` and `enablingTool: 'get_advice'`; an unknown ref
  remains bare `UNKNOWN_ID`. The same pending disclosure is wired into basis
  contracts and work-order signal rejections.
- `NC-12` — the `get_advice` hand-written schema types `source`/`sourceId`/
  `topic`/`crop_id` as strings; dispatching `{ source: 123 }` returns
  `VALIDATION_ERROR`.
- `NC-13` — the same day's `neighbour_coffee` read matches in morning and
  afternoon; a different day draws a different observation.

### Still environment-limited

- No live model-provider or 365-day full dispatcher run was executed (compute
  limited by instruction). The fixed-seed behaviors above were exercised through
  the real tool handlers and the real Night finance composer.
