# Verification

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/`
tree. No runtime probe, `bun test`, full check chain or live provider was run;
every claim in this folder is **source-verified**.

## Fixed probe frame (recorded, not executed)

| Field | Value |
|---|---|
| Seed | `contractors-crop-consultant-agronomist` |
| Ruleset | `standard` (engine default) |
| Opening scenario | `buildStartingState(loadCatalogBundle())` (40-acre `home_place_40` starting lease) |
| Horizon | 365 days / 1,460 ticks |
| Runtime probe | **not performed** |

## Prompt source anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/consultation.ts#SPECIALISTS` | yes | yes | yes | 14 |
| `src/farmbench/engine/consultation.ts#SPECIALIST_TOPICS` | yes | yes | yes | 5 |
| `src/farmbench/engine/consultation.ts#requestConsultation` | yes | yes | yes | 5 |
| `src/farmbench/engine/consultation.ts#advanceConsultationNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/consultation.ts#MAX_CONSULTS_PER_SPECIALIST` | yes | yes | yes | 7 |
| `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` | yes | yes | yes | 4 |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | 13 |
| `src/farmbench/engine/reputation.ts#COUNTERPARTY` | yes | yes | yes | 127 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 21 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 9 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 517 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 27 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 32 |
| `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | yes | yes | yes | 2 |
| `src/farmbench/engine/soil.ts#nitrateLeachingKgHa` | yes | yes | yes | 6 |

## Additional symbols checked (source-verified)

| Symbol | Present | Called (not just declared) | Evidence |
|---|---|---|---|
| `consultation.ts#resolveSecondOpinion` | yes | yes — `consultationToolEntries` `resolve_second_opinion` | source-verified |
| `consultation.ts#consultationAlerts` | yes | yes — `observe-views.ts#buildObservationTail` (line 7624) | source-verified |
| `consultation.ts#cancelConsultation` | yes | yes — `consultationToolEntries` `cancel` | source-verified |
| `consultation.ts#cropConsultantStanding` | yes | yes — `manage_consultation action=status` | source-verified |
| `consultation.ts#advanceConsultationNight` | yes | yes — `finance-system.ts` Night chain (line 182), reached from `runTick` | source-verified |
| `tools/registry/consultation.ts#consultationAliasToolEntries` | yes | yes — `registry.ts#ALIAS_TOOL_ENTRIES` → `providerVisibleTools`/`findTool` | source-verified |
| `info-network.ts#PUBLISHED_ADVICE_SOURCES` (`crop_consultant`) | yes | yes — `get_advice`, `get_info_network` observation | source-verified |
| `info-network.ts#adviceObservation`/`adviceQualityMultiplier` | yes | yes — `get_advice` fidelity chain | source-verified |
| `reputation.ts#COUNTERPARTY.agronomist` / `.cropConsultant` | yes | written by consultation; `.agronomist` read by `cropConsultantStanding`; `.cropConsultant` write-only (AGRO-03) | source-verified |
| `field-work-resistance.ts#sprayThresholdBlock` | yes | yes — `spray_field` handler (line 396) | source-verified |
| `observe-alerts.ts#noticeEnablingTool` (`CONSULT_REPLY_READY → manage_consultation`) | yes | yes — observation notices slice | source-verified |

## Source files cited

- `src/farmbench/engine/consultation.ts` — present
- `src/farmbench/engine/finance-system.ts` — present (Night caller)
- `src/farmbench/engine/info-network.ts` — present
- `src/farmbench/engine/info-subscriptions.ts` — present
- `src/farmbench/engine/info-state.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/machinery.ts` — present
- `src/farmbench/engine/observe.ts` / `observe-views.ts` / `observe-alerts.ts` — present
- `src/farmbench/engine/reputation.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/soil.ts` — present
- `src/farmbench/engine/state/invariants.ts` / `invariants-extra.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/registry/consultation.ts` — present
- `src/farmbench/tools/registry/info-advice.ts` — present
- `src/farmbench/tools/registry/field-work-resistance.ts` — present
- `src/farmbench/tools/registry/field-work.ts` — present
- `src/farmbench/tools/registry-work-orders.ts` — present
- `src/farmbench/tools/registry/machinery/hire-contractor.ts` — present

## `lat.md` references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/lat.md` | yes |
| `lat.md/information-programs.md#Professional consultations` | yes |
| `lat.md/information-programs.md` (Advice and rumours) | yes |
| `lat.md/precision-agronomy.md#Scouting` | yes |
| `lat.md/crop-operations.md` | yes |
| `lat.md/nutrient-herd-detail.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/community-welfare.md#Counterparty reputation` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/scheduler.md` (conflicted crop consult) | yes |
| `lat.md/providers.md` (consult schema projection) | yes |

## Documentation-vs-source consistency checks

| Check | Result | Evidence |
|---|---|---|
| Specialist profile matches prompt | yes — label `Crop consultant`, 15000, 3d, 0.86, 0.12, conflict true, topic `crop` | source-verified |
| Tool exposed once + provider-visible | yes — `manage_consultation` once; `request_consultation` is a separate provider-visible alias | source-verified |
| `lat.md` says `consultationAlerts` feeds `buildObservation` | holds via `observe-views.ts#buildObservationTail` | source-verified |
| `lat.md` says `advanceConsultationNight` resolves on `consult.reliability` | holds (`uniform(seed,'consult.reliability',...)`) | source-verified |
| `lat.md` says agronomist consult reply latency is separate from source lag | holds (3 vs 1 day) | source-verified |
| `lat.md` says a conflicted crop consult clears through `resolveSecondOpinion` | holds | source-verified |
| Prompt names `apply_fertilizer` | actual registry name is `fertilise_field` (plus work-order `operation=fertilize`) — naming note only | source-verified |

## Test drift observed

- `tests/unit/entity-readiness/contractors-crop-consultant-agronomist.test.ts`
  `AGRO-006 positive` asserts
  `expect(findTool('request_consultation')).toBe(findTool('manage_consultation'))`.
  Current source returns a distinct alias definition object from
  `ALIAS_TOOL_BY_NAME` (same invoke closure, request-only schema). This is test
  drift, not a product regression; `tests/consultation-alias.test.ts` already
  asserts the behavioural expectation (`alias` defined + books a consult).
  Reported as AGRO-07; tests were not modified and not executed.

## Summary

- Anchors checked: 15 (all present, exported, referenced)
- Additional symbols checked: 11 (all wired to live callers)
- Missing anchors: 0
- Unexported anchors: 0
- `lat.md` references unresolved: 0
- Runtime probes performed: 0
- Findings: 2 Medium (AGRO-01, AGRO-02), 5 Low (AGRO-03..AGRO-07)
- Overall verdict: **Partially functional** (source-verified; not runtime-probed)

---

## Post-remediation verification (2026-12-31)

Runtime probes were performed with targeted tests only; no full suite, build or
live provider was run. The original source-verified evidence above is retained.

### Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/contractors-crop-consultant-agronomist.test.ts` | **29 pass / 0 fail** (138 expect calls) — includes new `AGRO-01`..`AGRO-06` positive/negative regressions and the fixed `AGRO-006` alias assertion |
| `bun test tests/consultation-conflict.test.ts` | **8 pass / 0 fail** (36 expect calls) — conflict hold, cleared-second-opinion lag, ration gate, reconciliation |
| `bun test tests/unit/entity-readiness/contractors-accountant.test.ts` | **25 pass / 0 fail** — second-opinion projection path unchanged |
| `bun test tests/unit/engine/consultation-budget-scope.test.ts` | **8 pass / 0 fail** — budget, cancellation, second opinions |
| `bun test tests/unit/engine/enh-slice-23b.test.ts` | **5 pass / 0 fail** |
| `bun test tests/unit/entity-readiness/contractors-nutritionist.test.ts` | **27 pass / 8 fail** — failures are pre-existing unrelated nutritionist conflict-gate expectations; the changed `NUT-M3` test passes |
| `bun test tests/unit/contractfixes-consultation.test.ts` | **5 pass / 1 fail** — the failing test is the pre-existing nutritionist conflict-gate case, not this report's agronomist path |
| `bunx biome check src/farmbench/engine/consultation.ts src/farmbench/tools/registry/field-work-resistance.ts src/farmbench/tools/registry/consultation.ts tests/unit/entity-readiness/contractors-crop-consultant-agronomist.test.ts` | Pass (no errors) |
| `bunx biome check src/farmbench/engine/state/invariants-extra.ts tests/consultation-conflict.test.ts tests/unit/entity-readiness/contractors-nutritionist.test.ts` | Pre-existing import-sort/formatting errors outside this task's hunks; none introduced by this change |
| `bunx lat check` | 274 pre-existing repo-wide errors; zero errors reference the added `lat.md/information-programs.md` links (`cropConsultantStanding`, `secondOpinionClearedAt`, `consultEnablingTool`) |
| `bun run types` | Terminated after 120s (environment-limited; full-project `tsc --noEmit` did not finish quickly) |

### Verified behaviour deltas

- A cleared second opinion now flips the advice alert and `consultEnablingTool`
  to a callable next tool (`spray_field` for crop, or the stored
  `recommendedSuggestion` mapping) after its eligible day; a redundant
  `resolve_second_opinion` returns `PRECONDITION_FAILED`.
- One free second opinion charges `extension_bulletin.ownerHours` (0.25) at the
  16h advice seam, refuses `NO_OPERATOR` when exhausted, stamps a 3-day eligible
  day, and yields the same confidence on later days with the same seed.
- `manage_consultation action=status` publishes `cropConsultantStanding` as
  `{ score, band }` only; the crop fee remains 15,000¢; booking moves the
  `crop_consultant` advisor standing read by `advisorStandingReport`.
- `fieldId` scopes the crop-consult spray hold; the rejection payload includes
  `consultId`; unscoped consults still hold every field.
- Duplicate-brief responses publish `existingId`, `windowDays` and
  `retryDay`; identical re-asks succeed after the window.
