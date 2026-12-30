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

