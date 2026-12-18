# Verification record: prepaid information feeds

## Method and limits

- Source-first static audit only. No `bun test`, `npm test`, test harness, full check chain, live model provider / LLM API, or fixed-seed dispatcher probe was run (operator-forbidden). **Runtime behaviour was not re-probed.**
- Current findings derive from the working tree read on 2026-12-18. Prior reports under `prompt_results/entity-readiness/sensor/prepaid-subscription-feeds/` were read as historical leads only, for IDs and probe ideas; no current status was carried over.
- Evidence frame: seed `3`, ruleset `standard` (difficulty `standard`, observability `full`), opening scenario `standard` (`src/farmbench/catalog/data/run-modes/modes.json` `starting_capital_cents: 10000000`), horizon 365 days / 1,460 phase ticks. Recorded, not executed.
- Labels used: **source-verified** for all current claims below; **committed-artifact** for dated manifests; **historical** for prior-audit text; **runtime-probed** appears nowhere because no probe was authorized.

## Docs read first (as required by the prompt)

Non-test markdown directly under `lat.md/`: `land-water.md` (entity audit contract), `information-programs.md` (`Sensors and subscriptions`, `Professional consultations`, `Final program readout`, `Advice and rumours`, `Information dating`), `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `invariants.md`, `state-model.md`, `error-model.md`, `scoring.md`, plus root `README.md` and `CHANGELOG.md`. No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` was used to establish status.

## Source files inspected (with symbols)

- `src/farmbench/engine/info-subscriptions.ts` — `SUBSCRIPTION_CATALOG` :32-85, `subscriptionDefinition` :92-100, `createActiveSubscription` :103-124, `activeSubscriptions` :127-140, `pruneExpiredSubscriptions` :142-147, `hasActiveSubscription` :150-158, `subscriptionNoiseMultiplier` :162-173, `advisedVisitCostCents` :176-186, `advisedLagDays` :194-208, `scoutingSubscriptionMultiplier` :211-226, `coveredNoiseMultiplier` :233-249, `adviceSubscriptionMultiplier` :256-296.
- `src/farmbench/engine/info-sensors.ts` — `publishedSensorNoiseMultiplier` :101-105, `sensorCatalogExpiry` :115-123, `sensorNoiseMultiplier` :203-220.
- `src/farmbench/engine/info-state.ts` — `infoDate` :309-317, `addInfoDays` :320-329, `compareInfoDates` :332-334, `infoNotExpired` :337-345, `offsetInfoDays` :348-357, `adviceAlerts` :260-305, `subscriptionRecords` field :211.
- `src/farmbench/engine/info-network.ts` — `PUBLISHED_ADVICE_SOURCES` :51-132, `MIN_ADVICE_ERROR_BAND_MULTIPLIER` :402, `adviceObservation` :429-468.
- `src/farmbench/engine/state/invariants-community.ts#assertSubscriptions` :300-342; `src/farmbench/engine/state/invariants.ts` :61, :196.
- `src/farmbench/tools/registry/info-economy.ts` — `MAX_SUBSCRIPTIONS` :112, `informationNetworkSnapshot` :144-182, `subscribe` :467-582, `get_subscriptions` :584-624, `scout_field_visit` :626-787, `run_strip_trial` :864-1055.
- `src/farmbench/tools/registry/info-advice.ts` — `get_advice` schema :247-271, free-read sources/expiry :362-435, `advisedVisitCostCents` call :446, `advisedLagDays` call :539, fidelity chain :551-603, response :730-801.
- `src/farmbench/tools/registry/observe.ts` — weather-band premium check :540-601; `src/farmbench/engine/observe.ts#buildObservation` info view :4114-4190.
- `src/farmbench/tools/registry.ts` — `canonicalArgKeys` :294, `readToolArgKeys` :346, `mutationToolArgKeys` :392, `aliasExpandedSchema` :415, `fallbackInputSchema` :435, `validationSchemaFor` :260, `REQUIRED_TOOL_ARGS` :491, `TOOL_REGISTRY` :844, `TOOL_BY_NAME` :908, `isAgentAdmitted` :962, `providerVisibleTools` :968, `availableToolsForState` :1054, `exportToolSchemas` :1157.
- `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` :1401 and `input-schema-fallbacks.json` (generated table); `docs/reference/tools/observe-6.json` (`subscribe` schema, `committed-artifact`).
- `src/farmbench/runner/tool-validation.ts#validateToolArgs` :252; `src/farmbench/runner/dispatcher.ts#invokeTool`/`#invokeToolCore`; `src/farmbench/tools/registry/info-common.ts#payCash` :55-82.
- Repo-wide caller searches for `pruneExpiredSubscriptions`, `hasActiveSubscription`, `adviceSubscriptionMultiplier`, `advisedVisitCostCents`, `advisedLagDays`, `subscriptionRecords`, `assertSubscriptions` to confirm there is no Night/tick subscription sweep and no alternative settlement outlet.

## Derived results (source-verified)

1. **Catalog** — four closed feeds with prices 18,000/24,000/42,000/60,000c, 365-day terms and explicit covered-source lists; a caller cannot declare id, coverage, cost, term or fidelity.
2. **Purchase** — one balanced `professional_fees`/`cash` posting, catalog-derived record and inclusive expiry; `UNKNOWN_ID`, `ALREADY_ACTIVE`, `INSUFFICIENT_FUNDS`, `NO_OPERATOR` and `VALIDATION_ERROR` are specific and non-destructive. `LIMIT_REACHED` is unreachable (PS-02).
3. **Coverage** — `adviceSubscriptionMultiplier` requires both source id and kind match; uncovered sources keep fidelity 1 and the published 0.25-bucket error band with a 0.15 floor. No hidden truth or realized noise draw is published.
4. **Lag/fee** — `advisedLagDays` takes the largest covering reduction; `advisedVisitCostCents` zeroes only covered fees; both are consumed by `get_advice`. `advisory_desk`'s waiver/lag benefits are vacuous (PS-01).
5. **Expiry** — `infoNotExpired` inclusive boundary gives exactly 365 valid days and blocks reuse next season; benefits stop at read time with no write. Records are never swept outside `subscribe` (PS-03); the published `expiresAt` lacks an inclusive label (PS-04).
6. **Settlement/NAV** — subscription purchases post once through the ledger; no sale outlet treats subscription state as a price multiplier. No unexpired-value asset is credited (PS-05). The observation headline misstates per-read fidelity (PS-06), but both are advisory projections with `settlementInput: false`.
7. **Resolved since prior audit** — three prompt-listed resolved symbols plus the catalog-pinning invariant, explicit `noiseMultiplier` refusal and published source-id coverage are documented in [findings-and-fixes.md](findings-and-fixes.md#resolved-since-prior-audit).

## What this audit cannot prove

- No fixed-seed 365-day run was executed, so terminal-state reachability, repeatability across a real year boundary, cash/NAV durability under a live tick sequence, and economic viability (e.g. whether 24,000c for a fee waiver plus fidelity pays for itself) are **not verified**.
- A source-only audit can establish the vacuous waiver (PS-01), the unreachable cap (PS-02), the missing sweep caller (PS-03), the unlabelled expiry (PS-04), the absent NAV asset (PS-05) and the combined-noise headline (PS-06) as current static facts. It cannot prove that a dispatcher path succeeds at runtime.
- Committed artifacts (`docs/reference/tools/observe-6.json`) are dated evidence of a schema at commit time, not proof that today's generated schema is byte-identical; current claims rest on the TypeScript source.
