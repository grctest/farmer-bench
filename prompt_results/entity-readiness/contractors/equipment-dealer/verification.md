# Verification - `equipment_dealer` entity audit

## Fixed evidence parameters

| Parameter | Value |
|---|---|
| Seed | `farmbench-audit-equipment-dealer-01` (chosen for this audit; no runtime probe was authorized) |
| Ruleset | `realism_v1` - the only ruleset id `src/farmbench/engine/run-config.ts#resolveRunConfig` emits (line 233) - with difficulty `standard` and observability `full` |
| Opening scenario | `src/farmbench/engine/scenario.ts#buildStartingState` - default home-place farm, `configId: 'standard'` |
| Horizon | 365 days / 1,460 ticks (one crop year, four phases per day) |

Every stage document repeats these parameters. No result in this audit was produced by executing a run, a dispatcher, or a test.

## Method

This is a source-first, read-only audit of the `equipment_dealer` counterparty. The prompt `prompts/plan-prompt/contractors-22-equipment-dealer.md` was read in full first. Then the design docs named in its section 1 were read: every non-test Markdown file directly under `lat.md/` was enumerated and the dealer-relevant set read in full - `information-programs.md`, `machinery-labor.md`, `events-markets.md`, `finance.md`, `finance-night.md`, `providers.md`, `enterprise-economics.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `scheduler.md`, `scoring.md` - plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not consulted.

Reality was then re-derived from current source, starting at `src/farmbench/tools/registry.ts#TOOL_REGISTRY` and following `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys` and `invokeToolCore` into each dealer handler, then into the engine mutation, the Night/scheduler caller, the observation, the ledger/NAV settlement and the invariants.

Every material claim is labelled with one evidence class:

- **source-verified** - read directly from the current source tree;
- **committed-artifact** - a committed test or reference artifact pins it; the test was read, never run;
- **runtime-probed** - none in this audit;
- **historical** - from an earlier report, not proof of current status.

Source-derived arithmetic can prove an impossibility or an internal inconsistency (for example the used-machine NAV mark below its price); it cannot prove that a dispatcher path succeeds.

## Not run

- `bun test` and every test file: not run.
- The check chain (`check`, `lint`, `typecheck`, `reference:check`, dependency-cruiser, file-size, cycles, function-size): not run.
- A live model provider or a provider session: not called.
- A fixed-seed public-dispatcher probe: not run - the prompt makes it optional only with explicit operator authorization, and none was given.

Runtime behavior is therefore **not re-probed**. Stages that would normally end in a 365-day run are reported as source-supported or not verifiable, never as runtime success.

## Section-4 symbol resolution against the current tree

Every citation in the prompt's section 4 was resolved. All files and symbols exist.

| Citation | Status |
|---|---|
| `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` | present (line 51); `equipment_dealer` entry 102-111 |
| `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` | present (line 235); one `get_advice` entry, order 54 |
| `src/farmbench/engine/quote.ts#equipmentDealerQuote` | present (line 57); **not** the charge authority (EQD-01) |
| `src/farmbench/engine/equipment-advice.ts#dealerEquipmentRecommendation` | present (line 34) |
| `src/farmbench/engine/machinery.ts#dealerRepairQuoteCents` | present (line 1062) |
| `src/farmbench/engine/machinery.ts#AUCTION_RELIST_COST_CENTS` | present (line 1829) |
| `src/farmbench/engine/reputation.ts#COUNTERPARTY` | present (line 16); no dealer key (EQD-15) |
| `src/farmbench/engine/negotiation.ts#counterpartyKind` | present (line 32); `equipment_dealer` falls through to `unknown` |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | present (line 1157) |
| `src/farmbench/engine/observe.ts#buildObservation` | present (line 4013) |
| `src/farmbench/engine/tick.ts#runTick` | present (line 83) |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | present (line 150) |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | present (line 1291) |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | present (line 127) |

No citation is missing. The dealer financing constants also resolve: `src/farmbench/engine/credit.ts#DEFAULT_PRIME_PCT` = 8.0 (line 909, i.e. 800 bps), `RATING_SPREAD_PCT` A 2.5 / B 4.0 / C 6.0 (81-85) and `CREDIT_PRODUCT_TERM_DAYS.dealer_financing` = 1,095 (826).

## Premise corrections established from source

These are prompt-level premises that the current tree does not support. They are recorded here rather than as repository findings because they are not claims in the repository.

1. **Lead time is per machine, not uniformly by tier.** The prompt says new-machine lead times are "7/14/21/28/35/42 days by tier". `src/farmbench/catalog/data/equipment.json` assigns `lead_time_days` per machine from `{0, 7, 14, 21, 28, 35, 42}`: T1 rows span 0-28 (for example `combine_class7` 14, `milking_parlor` 28), T2 rows 7-35, T3 rows 21-42. `src/farmbench/engine/machinery.ts#equipmentLeadTimeDays` (668-685) prefers the catalog value and only falls back by kind/tier (`FALLBACK_LEAD_TIME_DAYS`: specialist 28, T3 28, T2 14, otherwise 0). There is no "tier-6"; the catalog publishes T1/T2/T3.
2. **Ruleset name.** `resolveRunConfig` always emits `rulesetId: 'realism_v1'`; `standard` is the default difficulty tier, not a ruleset id.
3. **The dealer's 0c fee is independent of subscriptions.** The source is free even with no subscription, so a "waived" fee cannot be observed as a discount (EQD-10).

## Committed artifacts consulted (read, not run)

- `tests/dealer-quote.test.ts` - pins caller-price echoing, the failed-settlement fee, the free relist and the seeded new/used draw.
- `tests/unit/entity-readiness/contractors-equipment-dealer.test.ts` - covers prior readiness fixes ED-01..ED-14 (financed loan identity, advice persistence/consumption, conflict visibility, lead time and horizon, cancel reversal, auction preview, calibration stamp, owner hours, guards). Its existence is committed-artifact evidence of intent; it is not evidence that the tests pass today.
- `CHANGELOG.md` - historical statements about remediation waves, treated as historical, not current proof.

The prior equipment-dealer report that occupied the target folder (`DEAL-A1`, seven stage documents) is **historical**. It was replaced by this report; nothing in it was used to establish current status.

## Determinism and the fixed-parameter reasoning

All dealer randomness is stream-addressed and integer-day based: the recommendation draw is `uniform(seed, 'dealer', 1, 'dealer:equipment_dealer', 0)` (`src/farmbench/engine/equipment-advice.ts` 54-60), the auction hammer is `uniform(seed, 'machinery.auction', day, ...)` (`src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` 1992-1998), and lead time is `dayOrdinal(yearIndex, day) + leadTimeDays` with wrap into the next year (`src/farmbench/engine/machinery.ts#dayOrdinal` 688-696). On the recorded parameters the same seed and calls replay exactly, which is why a single seed cannot establish economic viability and why no stage claims a run outcome.

## Limitations

- No runtime evidence: delivery, auction settlement, loan interest and the 365-day terminal state are reasoned from source only.
- Catalog-derived numbers were read from `src/farmbench/catalog/data/equipment.json` and `src/farmbench/catalog/data/finance/finance.json`.
- Economic findings are arithmetic on published constants and current state writers, not measured season results.
