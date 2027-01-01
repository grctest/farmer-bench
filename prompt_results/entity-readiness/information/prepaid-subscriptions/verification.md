# Verification

Static re-derivation on 2026-12-29 against the current `src/` and `lat.md/`
tree. **No runtime probe was executed** (no `bun test`, no full check chain,
no live model/provider run). Committed tests are cited only as
`committed-artifact` expectations, never as proof of today's runtime.

## Recorded probe parameters

| Parameter | Value |
|---|---|
| Seed | `audit-prepaid-06` |
| Ruleset | `realism_v1` (`RulesetId` in `state/advanced-systems-state.ts`) |
| Opening scenario | standard `buildStartingState(catalog)` farm (`farm-year-1y` 365-day style) |
| Horizon | 365 days / four-phase clock |
| Runtime probe | not executed (explicitly marked `not re-probed`) |

## Evidence classes

- **source-verified** — every current-behavior claim in this report.
- **committed-artifact** — existing tests under `tests/` (e.g.
  `tests/subscription-cap.test.ts`,
  `tests/unit/entity-readiness/contractors-paid-weather-service.test.ts`) used
  only to locate intended behavior and regression scenarios.
- **runtime-probed** — none.
- **historical** — prior report contents; none used to establish current status.

## End-to-end call chain checked

1. `TOOL_REGISTRY` → `providerVisibleTools()` / `isAgentAdmitted` /
   `exportToolSchemas()` (`src/farmbench/tools/registry.ts:1000-1013,1208`).
2. `availableToolsForState` phase + domain gating
   (`src/farmbench/tools/registry.ts:1092`). `subscribe`, `get_subscriptions`
   and `get_advice` are domain `observe`, phase `*`.
3. Dispatcher: `normalizeToolArgKeys` (`registry-types.ts:354`) →
   `validateToolArgs` (`runner/tool-validation.ts:252`) → `invokeTool` →
   `invokeToolCore` (`runner/dispatcher.ts:961,1124,1402`) → handler.
4. Handler → engine → state write:
   - `subscribe` in `tools/registry/info-economy.ts:469` →
     `createActiveSubscription` (`engine/info-subscriptions.ts:103`) →
     `payCash`/`withInfo` → `infoNetwork.subscriptionRecords`.
   - `get_subscriptions` in `info-economy.ts:667`.
   - `get_advice` in `tools/registry/info-advice.ts:271` →
     `advisedVisitCostCents` (`:176`), `advisedLagDays` (`:194`),
     `adviceSubscriptionMultiplier` (`:256`) → `adviceObservation`
     (`engine/info-network.ts:432`).
5. Night caller: `advanceAdviceNight` (`engine/market-advice.ts:394`) called by
   `src/farmbench/engine/finance-system.ts:183` to resolve lagged signals.
6. Observation: `buildObservation` (`engine/observe.ts:5509`), info block
   (`observe.ts:5637-5820`), including `subscriptionIds`, `noiseMultiplier`,
   `coveredSourceIds`, `availableSubscriptions`, per-read `deliveredLagDays`
   and `chargedCostCents`.
7. Invariants: `assertSubscriptions`
   (`engine/state/invariants-community.ts:300`), registered at
   `engine/state/invariants.ts:201`.
8. Ledger/NAV: `payCash` posts `professional_fees` debit / `cash` credit;
   `subscriptionRecords` carry no residual asset, so cash/NAV reflect the
   expense once.

## Source symbol anchors

| Anchor | File | Exported | Occurrences beyond declaration |
|---|---|---|---|
| `engine/info-subscriptions.ts#SUBSCRIPTION_CATALOG` | present | yes | yes (registry, observe, invariants, info-value) |
| `engine/info-subscriptions.ts#createActiveSubscription` | present | yes | yes (`info-economy.ts:631`) |
| `engine/info-subscriptions.ts#adviceSubscriptionMultiplier` | present | yes | yes (`info-advice.ts:583`, `info-economy.ts:693`) |
| `engine/info-subscriptions.ts#advisedLagDays` | present | yes | yes (`info-advice.ts:571`, `observe.ts:5789`) |
| `engine/info-subscriptions.ts#advisedVisitCostCents` | present | yes | yes (`info-advice.ts:404,478`, `observe.ts:5795`) |
| `engine/info-subscriptions.ts#pruneExpiredSubscriptions` | present | yes | yes (`info-economy.ts:592`) |
| `engine/info-subscriptions.ts#hasActiveSubscription` | present | yes | yes (`info-economy.ts:597`, `registry/observe.ts:618`) |
| `engine/info-sensors.ts#publishedSensorNoiseMultiplier` | present | yes | yes |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/land-water.md` | yes |
| `lat.md/information-programs.md#Sensors and subscriptions` | yes |
| `lat.md/information-programs.md#Professional consultations` | yes |
| `lat.md/information-programs.md#Final program readout` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `README.md`, `CHANGELOG.md` | yes |

## Summary

- Anchors checked: 8; missing: 0; zero-caller: 0; unexported: 0.
- lat.md anchor failures: 0.
- Runtime-probed claims: 0.
- Fixed-seed 365-day terminal run: not executed (blocker: source-only audit
  policy in prompt).


---

# Post-implementation verification (2026-01-01)

Fresh runtime evidence after implementing all eight findings. Each command was
run against the current tree; only the touched files were checked.

| Command | Result |
|---|---|
| `bun test tests/subscription-cap.test.ts` | PASS — 12 tests, 0 fail |
| `bun test tests/unit/entity-readiness/subscription-timeliness-farmer.test.ts` | PASS — 9 tests, 0 fail |
| `bun test tests/unit/backlog-agent2-r2.test.ts` | PASS — 7 tests, 0 fail |
| `bun test tests/unit/r94-agent2-projections.test.ts` | PASS — 5 tests, 0 fail |
| `bun test tests/unit/r94-agent2-projections.test.ts tests/unit/contractfixes-info.test.ts` | PASS — 10 tests, 0 fail |
| `bunx biome format --write tests/subscription-cap.test.ts tests/unit/r94-agent2-projections.test.ts tests/unit/backlog-agent2-r2.test.ts tests/unit/entity-readiness/subscription-timeliness-farmer.test.ts` | formatted |
| `bunx biome check <touched source files>` | no new lint errors; remaining findings are pre-existing in shared files |
| `bunx tsc --noEmit` | PASS — no type errors |
| `lat check` | ran after the `lat.md/information-programs.md` edit: exit 0, no diagnostics in the touched file; 297 pre-existing findings remain elsewhere in the repo |

## Regression coverage added / updated

- F-01: free sources are not reported as subscription-covered (`subscription-timeliness-farmer.test.ts`).
- F-02: expired list + observation + `subscribe` alert; expiring-today stays active (`subscription-timeliness-farmer.test.ts`, `subscription-cap.test.ts`).
- F-03: forged/extended/moved records rejected, fresh record valid (`subscription-cap.test.ts`).
- F-04: catalog-size cap and duplicate rejection (`subscription-cap.test.ts`; stale fabricated-12-record test replaced).
- F-05: `advisory_desk` description has no fee-waiver claim (`subscription-timeliness-farmer.test.ts`).
- F-06: coverage-scoped offer projection (`subscription-timeliness-farmer.test.ts`, `r94-agent2-projections.test.ts`; stale 0.39 expectation replaced).
- F-07: same-day cancellation + PRECONDITION_FAILED on lapsed record (`subscription-cap.test.ts`, `backlog-agent2-r2.test.ts`).
- F-08: retained read keeps charged cost/lag (`subscription-timeliness-farmer.test.ts`, pre-existing and passing).

## Golden / reference artifacts

Not regenerated. Observation snapshots containing `info.availableSubscriptions`
(with active subscriptions) or `info.expiredSubscriptionIds` are stale by
design after F-02/F-06; documented in `findings-and-fixes.md`.
