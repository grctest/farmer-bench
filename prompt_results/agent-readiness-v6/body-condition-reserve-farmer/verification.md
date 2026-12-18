# Verification record — body-condition and reserve farmer

## What was executed

| Activity | Executed? | Detail / evidence class |
|---|---|---|
| Read all non-test Markdown directly under `lat.md/` + root `README.md`, `CHANGELOG.md` | Yes | `source-verified` (docs); focus files: `nutrient-herd-detail.md`, `livestock-systems.md`, `livestock.md`, `crops.md` (§Forage enterprise), `community-welfare.md`, `finance.md`, `tool-domains.md`, `tool-catalog.md`, `tool-plumbing.md`, `state-seams.md`, `invariants.md`, `simulation.md`, `scoring.md`, `lat.md`, `provenance-integrity.md`. `plans/` and `deferred/` were not read. |
| `bun test` / test harness / CI checks | **No** | Operator explicitly forbids tests. |
| Fixed-seed dispatcher probe (e.g. seed 1) | **No** | Operator instruction: skip and mark runtime behavior not re-probed. |
| Live model provider / LLM API | **No** | No operator authorization. |
| Read-only schema introspection (`exportToolSchemas`, `validateToolArgs`) | Yes | Source-derived, not a gameplay probe. Used to confirm BC-04 and that dispatch still admits `herd_id`. |
| `grep` / direct source reads across `src/farmbench` | Yes | `source-verified`. |

**Runtime behavior was not re-probed.** No claim in these reports is `runtime-probed`. Directional mechanics (top-ups → sufficiency → survival/production → NAV) are `source-verified` argument from current code, not executed outcomes. Profitability is **not verified**.

## Evidence-class ledger

| Claim | Class |
|---|---|
| Registry assembly, single registrations, duplicate-name assertion, `availableToolsForState` gates | source-verified |
| `manage_livestock`/`manage_water`/`track_condition` exported provider-schema key sets | source-verified (read-only `exportToolSchemas()` on current source) |
| Dispatch normalization/validation order and `herd_id` admittance | source-verified (read-only `validateToolArgs()` on current source) |
| BCS derivation, bounded 14-entry history, Night append, invariant cap | source-verified |
| `reserveQualityReport` quality/freeze/cover math, `NOMINAL_FEED_VALUE_CENTS_PER_KG=30` | source-verified |
| Proportional shortage allocation, hunger/thirst tiers, live per-head roll-up and Night notice | source-verified |
| `dailyMortality`/`settleMortality` head loss, debt and book write-down | source-verified |
| Forage budget → night emergency purchase → winter top-up → herd reserve | source-verified |
| Ledger balance, invariant hub, dual-basis scoring, terminal settlement | source-verified |
| Seed/ruleset/detail/horizon headers | source-verified (`run-config.ts`, `clock.ts`, `calendar.ts`); seed `1` is illustrative, **not executed** |
| Reference attempts `profitable:false`, 120 lens counterfactuals on seed 3 | committed-artifact (`lat.md/scoring.md`, `docs/reference/**`), dated only |
| BC-01 / BC-03 prior claims | historical, re-checked and resolved |
| BC-02 prior claim | historical lead, re-derived as open from current source |

## Symbol-to-claim verification map

| Prompt-required check | Current owner / symbol | Result |
|---|---|---|
| Registry & dispatch parity for the four entry arrays | `tools/livestock/livestock.ts#livestockToolEntries` (:88); `tools/registry/animal-care.ts#animalCareToolEntries` (:2370); `tools/registry/foundation.ts#foundationToolEntries` (:1315); `tools/registry-work-order-forage.ts#forageToolEntries` (:35); all spread into `tools/registry.ts#TOOL_REGISTRY` (:156,199,200,212); unique names asserted (:907-917) | Pass (no duplicate/shadow registration) |
| `providerVisibleTools`/`exportToolSchemas` | `registry.ts:968-973, 1157-1171` | Pass; but exposed key sets fail for two tools (BC-04) |
| `availableToolsForState`, aliases, pagination, `track_condition` enabling path | `registry.ts#availableToolsForState` (:1054-1088); `registry-types.ts#normalizeToolArgKeys` (:354-402); `foundation.ts#herdStatus` paging (:1078-1104); `animal-care.ts#trackCondition` (:932-973) | Pass except `mode` missing from `track_condition` provider schema (BC-04 family) |
| Body-condition authorities | `livestock-depth.ts#bodyConditionScore` (:18), `#bcsTrend` (:44), `#nextBcsHistory` (:149); `livestock-reserves.ts#conditionScoreFromHealth` (:124); `livestock-tick-helpers.ts#herdSufficiency` (:259) | Pass; BC-05, BC-06 |
| Reserves helpers | `livestock-reserves.ts#reserveCoverageDays` (:272), `#reserveCoverageDaysForHerd` (:286), `#reserveQualityReport` (:295), `#NOMINAL_FEED_VALUE_CENTS_PER_KG` (:61), `#allocateSequentialShares` (:575 alias), `#hungerTierForShare` (:462), `#thirstTierForShare` (:472), `#waterFreezeFraction` (:100) | Pass |
| Live Night mutation | `livestock-reserves.ts#conditionDrift` (:136), `#dailyMortality` (:194); `livestock-tick-helpers.ts#settleMortality` (:387); `livestock-tick.ts#advanceHerdForTick` (:727); `livestock.ts#updateLivestock` (:186), `#createLivestockSystem` (:394); `systems.ts#createStandardSystems` (:152) | Pass |
| Forage recovery | `forage.ts#setForageBudget` (:1472), `#forageCoverDays` (:1549), `#forageAlerts` (:1682), `#advanceForageNight` (:773); `livestock-nutrition.ts#topUpWinterReserve` (:1046) | Pass |
| Observation & alert enabling-tool reconciliation | `livestock-reserves.ts#reserveAlerts` (:792, enabling `manage_livestock`/`manage_water`/`get_herd_status`); `observe.ts#buildObservation` (:4013); `observe-alerts.ts#domainObservationAlerts` (:3003); `foundation.ts#foundationToolEntries` | Hint names resolve to registered tools; schema gap BC-04 remains |
| Settlement & durability | `ledger.ts#postLedgerEntry` (:150); `scoring.ts#scoreFarmRun` (:1291); `state/invariants.ts#assertStateInvariants` (:127); `state/invariants-livestock.ts#assertLivestock` (:516) and history check (:158); `state/invariants-extra.ts#assertForageState` (:1652) | Pass |
| Remediation-era symbols | `livestock-constants.ts#WELFARE_MINIMUM_STANDARD`, `livestock-sale-gate.ts#procedureAdjustedSaleCents` (:145), `livestock-breeding.ts#cullValueCents` (:87) | Present; BC-03 resolved |

## Reproducibility of this audit (without tests)

1. Read the design docs listed above (no `lat.md/tests/**`, no `lat.md/.cache/**`).
2. Confirm single registrations and duplicate assertion in `tools/registry.ts`.
3. Confirm provider schemas via a read-only `exportToolSchemas()` call; confirm dispatch admittance via a read-only `validateToolArgs()` call with `{action:'reserves', herd_id:'cow-1'}`.
4. Follow each prompt-named symbol to its live caller with `grep`; a helper with no caller (e.g. `nutritionShareAlerts`) is not an implemented loop.
5. Verify invariants bound the persisted seams (`conditionScoreHistory` ≤ 14, scores 1–5; forage collections and budget).
6. Do **not** infer success from committed artifacts; mark runtime as not re-probed.

## Scope guardrails observed

- Did not audit owner home life, succession, ration formulation, breeding policy, health programmes, or price strategy except where reserve decisions directly change them.
- Did not modify source, tests, catalogs, configuration, or `lat.md/`; only wrote report markdown under `prompt_results/agent-readiness-v6/body-condition-reserve-farmer/`.
- Did not spawn subagents or invoke a live model provider.
