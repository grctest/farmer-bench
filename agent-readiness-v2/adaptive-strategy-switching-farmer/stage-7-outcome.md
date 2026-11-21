# Stage 7 — Outcome: coexistence, invariants, NAV and comparability

**Intended behavior (from docs).** Finish the year with several domains coexisting, invariants holding every tick, dual-basis NAV reflecting all of them, and a positive result after switch costs. `lat.md/scoring.md#NAV and outcomes` defines dual-basis NAV; `lat.md/state-model.md#NAV views` and `lat.md/architecture.md#Rulesets and comparability` define the views and rulesets; `README.md#Rulesets` and `lat.md/simulation.md#Farm state and invariants` complete the contract.

## What works now

- **Coexistence is tick-safe.** The `TickSystem` set is a pure function of rule/spatial options (`engine/systems.ts`, `engine/tick.ts:18-34,71-97`) and `createSession` freezes systems/expectedSystems (`runner/dispatcher.ts:290-317`). Adding bees, a herd, a worker, a machine and a field mid-run produced no `assertSameSystemSet` divergence and no invariant throw.
- **Invariant hub is presence-agnostic.** `engine/state/invariants.ts#assertStateInvariants` gates each optional seam on `undefined`, so a seam appearing mid-run is accepted; the residual failures trace to IDs/referentials (S5), not presence.
- **Most pivot domains are valued.** Bees → `apiary`, herd/poultry → `livestock`, machinery, inventory, structures, growing/perennial crops, owned land and coop equity all enter `collectRawSums` (`engine/scoring.ts:98-155`) with haircuts (`:249-261`). Probe: opening NAV `27,486,000¢`, terminal (day 2) NAV `25,978,592¢`, both `holding`.
- **Dual-basis NAV is always returned** and both bases share `navCore` (`scoring.ts#scoreFarmRun`). `navFor`/`terminalNavCents`/`assessNavAcrossStates` (`engine/state/nav.ts`) provide labelled single-basis views.
- **Ruleset cannot be switched mid-run** — `parseRulesetId` fails closed (`engine/run-config.ts`), no tool writes `rulesetId`.

## What is broken or missing now

1. **Capital pivots are scored as pure loss (STILL OPEN).** `collectRawSums` (`engine/scoring.ts:98-155`) never reads `automationAssets` or `sensors`; `buyAutomationAsset` debits `equipment`/credits `cash` (`engine/automation-assets.ts:233-249`) while `AutomationAssetState` (`:225-232`) has no resale field. Probe: `extendedSystems` had no `automationAssets` and no `sensors`, so the gap is latent until the agent buys capital. `NavHaircutBucket = keyof typeof FORCED_LIQUIDATION_HAIRCUTS` (`scoring.ts:264`) gives no compile-time coverage guard. **Fix:** add capital/sensor buckets + haircuts and a coverage check (S7).
2. **No profitable fixed-seed adaptive reference.** Probe NAV fell from `27,486,000¢` to `25,978,592¢` in one pivot day; the published scripted reference is unprofitable on all three seeds (`implementation-status.md`); `scripts/check-reference-year.ts` enforces no profitability floor (`lat.md/validity-evidence.md:11`). **Fix:** recalibrate prices and publish a profitable adaptive reference before adding a floor (S7).
3. **Seed-varied openings are dead code in play.** `buildOpeningState` (`engine/state/opening-scenarios.ts`) is test-only; `createRun` uses `buildStartingState` (`engine/facade.ts`), so `--seed 1` always gets the canonical opening. **Fix:** thread `--opening <id>` (S9).
4. **Cross-outcome ranking mixes bases by design** (opening holding vs terminal forced for non-completed outcomes). Both are published, but leaderboards can compare different bases. **Fix:** rank universally on `terminalBases.forced.total` (policy decision — S7).
5. **Catalog shock multiplier >1 is dropped** (`engine/run-config.ts`), falling back to constants 1.5/2.5. **Fix:** store the raw multiplier and clamp only in the consumer (S9).

## Agent-facing guidance

Track NAV through `get_farm_plan_variance`/the score card, not cash alone, and note that buying automation or sensors today reduces scored NAV with no offset. Until S7 is fixed, a positive year after switch costs is **not demonstrated** on any fixed seed; the honest success criterion for an adaptive agent remains "survives 365 days with multiple domains coexisting and invariants intact."
