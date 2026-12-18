# Verification method - `extension_bulletin`

## Fixed configuration reasoned about

| Field | Value | Authority |
|---|---|---|
| Seed | `1` | `src/farmbench/settings.ts#resolveSeed` fixed-mode fallback; `lat.md/public-api.md` |
| Ruleset | `realism_v1` | `src/farmbench/engine/run-config.ts#resolveRunConfig` (sole ruleset) |
| Opening scenario | `standard` (canonical) | `src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID` |
| Horizon | 365 days / 1,460 ticks | `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`; `lat.md/season-workflows.md` (`SEASON_HORIZON_DAYS` 365) |
| Livestock detail | `individual` | `src/farmbench/engine/run-config.ts#resolveLivestockDetail` |
| Spatial | 1 m cells, zones and grid on | `src/farmbench/engine/run-config.ts#SPATIAL_DEFAULTS` |

No run was executed. The configuration is recorded so any later probe can be replayed against the same coordinates.

## Evidence classes

- **source-verified** - read directly from current source under `src/farmbench` or the current `lat.md` documents.
- **committed-artifact** - a checked-in generated artifact (`docs/reference/tools/observe-5.json`, `docs/reference/scripted-year-baseline.json`, `CHANGELOG.md`).
- **runtime-probed** - **none**. No dispatcher probe was authorized, so every runtime behavior claim is marked "not re-probed".
- **historical** - prior audit text or changelog entries. Used only to preserve finding ids after the source-first pass, never to establish current status.

## Source-first procedure

1. Read the prompt in full, then all non-test Markdown directly under `lat.md/`, plus `README.md` and `CHANGELOG.md` (59 `lat.md` files, including the long `web-client.md` and `livestock-systems.md`, read in full through paging).
2. Derived the expected loop from `information-programs.md`, `marketing-channels.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md` and `tool-plumbing.md`.
3. Traced current code from the registry entry to the engine:
   - `src/farmbench/tools/registry/info-advice.ts` (`get_advice`)
   - `src/farmbench/engine/info-network.ts` (`PUBLISHED_ADVICE_SOURCES`, `adviceSource`, `adviceObservation`, `adviceBiasScore`, `adviceConflictDiscount`, `adviceQualityMultiplier`, `MIN_ADVICE_ERROR_BAND_MULTIPLIER`)
   - `src/farmbench/engine/market-advice.ts` (`adviceRequestId`, `adviceRequestKey`, `adviceOwnerHoursToday`, `chargeAdviceHours`, `resetAdviceVisitsForYear`, `makePendingAdviceRequest`, `advanceAdviceNight`, `adviceSaleDecision`, `adviceSalePriceMultiplier`, `adviceBoundedMultiplier`)
   - `src/farmbench/engine/info-state.ts` (`AdviceRead`, `MAX_ADVICE_READS`, `adviceReadId`, `recordAdviceRead`, `activeAdviceReads`, `adviceAlerts`, `infoNotExpired`)
   - `src/farmbench/engine/info-sensors.ts` (`SENSOR_CATALOG`, `publishedSensorNoiseMultiplier`, `sensorNoiseMultiplier`, `weatherSensorMultiplier`, `marketSensorMultiplier`)
   - `src/farmbench/engine/info-subscriptions.ts` (`SUBSCRIPTION_CATALOG`, `advisedVisitCostCents`, `advisedLagDays`, `adviceSubscriptionMultiplier`)
   - `src/farmbench/tools/registry.ts` (`TOOL_REGISTRY`, `availableToolsForState`, `providerVisibleTools`, `isAgentAdmitted`)
   - `src/farmbench/runner/dispatcher.ts` (`invokeTool`, `invokeToolCore`, `normalizeToolArgKeys`, `validateToolArgs`)
   - `src/farmbench/runner/tool-validation.ts` (`validateToolArgs`, `unsupportedToolArgs`, `ECHOED_SOURCE_ARG_KEYS`)
   - `src/farmbench/engine/state/invariants.ts` and `invariants-extra.ts#assertAdviceState`
   - `src/farmbench/engine/finance-system.ts` (Night call of `advanceAdviceNight`)
   - `src/farmbench/engine/labor-system.ts#advanceOwnerWellbeingTick` (Night reset of `wellbeing.workedHoursToday`)
   - `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (signal consumption)
   - `src/farmbench/tools/registry-work-orders.ts` (frost gate)
   - `src/farmbench/engine/consultation.ts#resolveSecondOpinion` (non-conflicted source)
   - `src/farmbench/engine/observe.ts` and `observe-alerts.ts` (info slice, advice alerts)
4. Grepped for every named helper's callers (`publishedSensorNoiseMultiplier`, `REPUTATION_TRUSTED_MIN_SCORE`, `advanceAdviceNight`, `chargeAdviceHours`, `adviceOwnerHoursToday`, `assertAdviceState`, `extension_bulletin`) to separate live consumers from exported-only helpers.
5. Read committed tests as artifacts of intent (`tests/unit/entity-readiness/contractors-market-analyst.test.ts`, `contractors-paid-weather-service.test.ts`, `midfixes-contract-advice.test.ts`, `final-workers-advice.test.ts`, `contractor-transaction-wellbeing-network.test.ts`, `enh-input-market-honesty.test.ts`, `enh-advice-journal-outcomes.test.ts`) without running them.
6. Only then read the prior report in this folder (`findings-and-fixes.md`, `README.md`) to preserve the historical `EXT-A1` id.

## What was checked

- Exactly one `get_advice` registration, its phase/domain, admission, and the committed provider schema.
- The published `extension_bulletin` profile against the prompt (0.78/0.02/3/0.25/0).
- Zero-fee cash gate, ledger no-op, owner-hour charge, lag resolution and staleness scaling.
- Seeded draw coordinates, stream registration, noise bounds, band derivation, band floor.
- Pending request creation, Night delivery, delivered-signal retention, sale-time resolution, price cap.
- Request/read/signal identity and the Night invariant over pending ids.
- Owner-hour counter lifecycle against the Night wellbeing reset.
- Read retention, observation disclosure, alert emission, enabling-tool hints.
- Rejection codes for every case named in the prompt.
- Persistence of every advice record inside `FarmState` and canonical snapshots.

## What was not checked / not claimed

- **No tests were run** (`bun test` forbidden) and **no check chain** was run (`dependency-cruiser`, `knip`, `check-*`, `validity`, etc.).
- **No live model provider** was called.
- **No runtime probe** was authorized, so I cannot claim that any dispatcher path *succeeds*; the EXT-01 crash is a source-derived impossibility argument (duplicate ids are constructed by the handler and rejected by the invariant), not an observed failure.
- Catalog counts, golden hashes and reference-year numbers were not regenerated or compared.
- Profit for the entity is not established; the published reference-year attempts are unprofitable and a single seed would not establish profitability anyway.
- No source, test, catalog, configuration or `lat.md/` file was modified.

## Deliverable map

- `README.md` - index and overall verdict.
- `01-identity-profile.md` ... `08-profit-invariants-repeatability.md` - one document per section-3 stage, each with an evidence matrix and the full trace fields.
- `findings-and-fixes.md` - ranked findings with exact fixes and positive/negative regressions.
- `verification.md` - this method record.
