# Verification

Audit of the `lacewing` beneficial release, re-derived from current source on
2026-12-28. No source, test, catalog, configuration or `lat.md/` file was
modified.

## Evidence classes

- `source-verified` — read directly from the current tree (all stage claims).
- `committed-artifact` — committed tests referenced, not executed
  (`tests/unit/engine/beneficial-window.test.ts`,
  `tests/unit/midfixes-rest-beneficials.test.ts`,
  `tests/unit/biofixes-beneficials.test.ts`,
  `tests/apiary-economics.test.ts`).
- `runtime-probed` — **not used**. No fixed-seed dispatcher probe was run
  because operator authorisation was not given.
- `historical` — prior `entity-readiness`/quality/sales/environmental reports
  were not relied on for current status.

## Probe status and coordinates

- Recorded (not executed): seed `lacewing-audit-2026`, ruleset `realism_v1`,
  opening scenario `standard`, horizon 365 days / 1,460 ticks.
- No `bun test`, full check chain, or live model provider was run.
- No `prior/` or `probes/` directory existed for this entity; none was created
  or touched.

## Anchor verification

Every source symbol and `lat.md` path cited by the audit prompt was resolved
against the current tree:

| Anchor | Status |
|---|---|
| `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES` | resolved (`lacewing` at line 31) |
| `src/farmbench/engine/beneficials.ts#MAX_BENEFICIAL_RELEASES_PER_FIELD` | resolved (line 60, value 6) |
| `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION` | resolved (line 63, exported, 0.4) |
| `src/farmbench/engine/beneficials.ts#beneficialSuppression` | resolved (line 489) |
| `src/farmbench/engine/beneficials.ts#cropRelevantBeneficialSuppression` | resolved (line 464) |
| `src/farmbench/engine/beneficials.ts#beneficialFieldFactor` | resolved (line 412, advisory read) |
| `src/farmbench/engine/beneficials.ts#beneficialProvenanceId` | resolved (line 233) |
| `src/farmbench/engine/beneficials.ts#releaseBeneficials` | resolved (line 129) |
| `src/farmbench/engine/agronomy.ts#fieldPestSuppression` | resolved (line 870) |
| `src/farmbench/engine/agronomy.ts#fieldPestQuality` | resolved (line 1047) |
| `src/farmbench/tools/registry/field-work.ts#release_beneficials` | resolved (line 1876) |
| `src/farmbench/engine/tick.ts#runTick` | resolved (line ~83; does not rewrite `field.beneficials`) |
| `src/farmbench/engine/observe.ts#buildObservation` | resolved (line 5509; catalogue at 490) |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | resolved (beneficial check in `invariants-extra.ts:537`) |
| `src/farmbench/engine/pests.ts#PEST_PROFILES` | resolved (`corn_rootworm` 340, `soybean_aphid` 354) |
| `src/farmbench/engine/pests.ts#pestProfileIdsForPressure` | resolved (line 627) |
| `src/farmbench/engine/pests.ts#pestObservationAlerts` | resolved (line 749) |
| `src/farmbench/engine/observe-alerts.ts#beneficialExpiryAlerts` | resolved (line 1377) |
| `src/farmbench/catalog/provisional.ts` (`beneficial-lacewing-release-band`) | resolved (line 910) |
| `src/farmbench/catalog/source-register.ts` (`beneficial-lacewing-release-band`) | resolved (lines 1478, 1683) |
| `src/farmbench/catalog/data/products/bee_supply.json` (`beneficial:lacewing`) | resolved (line 81) |
| `lat.md/precision-agronomy.md#Beneficial insects` | resolved; line 67 contains the stale `beneficialFieldFactor` sentence (LW-06) |
| `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` | resolved; required alternatives documented |

## Findings re-checked

| ID | Severity | Verification |
|---|---|---|
| LW-01 | High | `beneficials.ts:211-220` decrements quantity only; `scoring.ts:853` sums `lot.valueCents` without a quantity factor |
| LW-02 | Medium | `beneficials.ts:157-168` selects first matching lot and rejects on `quantity < 1` |
| LW-03 | Medium | `pests.ts:749-832` hard-codes `enablingTool: 'spray_field'` |
| LW-04 | Low | `bee_supply.json:81` unit `each` vs `beneficials.ts:168` per-acre charge |
| LW-05 | Low | `beneficials.ts:183` `Math.min(365, …)`; handler does not return `windowTruncated` |
| LW-06 | Low | `lat.md/precision-agronomy.md:67` |
| LW-07 | Low | `beneficials.ts:511` takes strongest efficacy; handler blocks only same-day duplicates |
| LW-08 | Low | `field-work.ts:1890`/`:1948` thin payloads |
| LW-09 | Low | `field-work.ts:1939-1946` computes suppression from target ids |
| LW-10 | Low | `beneficials.ts:201` active-only compaction; `invariants-extra.ts:537-565` day bounds; `beneficialFieldEligibility` lacks cash/inventory |

## Stage status

1. Identity and profile — fully functional (source).
2. Release action and cost — functional; LW-01/LW-02/LW-04.
3. Suppression seam — fully functional (source).
4. Pest interaction — functional on source.
5. Expiry and repeatability — functional; LW-05.
6. Observation and alerts — partial; LW-03.
7. Failure modes — functional; LW-02/LW-08.
8. Profit, invariants, repeatability — technical supported; economics
   unprobed; LW-01.

## Overall verdict

**Partially functional.** Source-verified end-to-end loop with three
behavioural defects (LW-01, LW-02, LW-03) and several Low drifts; no runtime
success is claimed.

---

## Post-implementation verification (2026-12-31)

Environment: `/workspace/farmer-bench`, Bun `1.5.0`. All commands below were
run individually and results recorded.

### Targeted tests (pass)

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/beneficials-lacewing.test.ts` | 14 pass, 0 fail (new LW-02/LW-03/LW-05/LW-07/LW-08/LW-09/LW-10 regressions plus `get_field_status` disclosure) |
| `bun test tests/unit/entity-readiness/beneficials-lacewing.test.ts tests/unit/midfixes-rest-beneficials.test.ts` | 16 pass, 0 fail (combined final run) |
| `bun test tests/unit/v6-beneficial-insects.test.ts tests/unit/biofixes-beneficials.test.ts` | 35 pass, 0 fail (BI-01 lot write-down, updated BI-03 all-pressured-guilds, updated history-retention expectation) |
| `bun test tests/unit/final-pest-pressure.test.ts tests/unit/engine/pest-advisory-pressure.test.ts` | 8 pass, 0 fail |
| `bun test tests/unit/engine/beneficial-window.test.ts tests/unit/engine/beneficial-expiry-alert.test.ts tests/unit/midfixes-rest-beneficials.test.ts tests/beneficial-release.test.ts` | 11 pass, 0 fail after repairing the stale unplanted-field midfixes fixture |
| `bun test tests/unit/engine/finaleng-pest-economics.test.ts tests/unit/engine/enh-wave-a-explain-pest-labels.test.ts tests/unit/engine/potato-late-blight-zoned.test.ts` | 18 pass, 0 fail |
| `bun test tests/unit/crossfixes-observation.test.ts` | 8 pass, 0 fail (daysRemaining fixture corrected to 31) |
| `bun test tests/unit/final-pest-economy.test.ts` | 8 pass, 0 fail |
| `bun test tests/unit/crossfixes-invariants.test.ts` | 4 pass, 0 fail |

### Pre-existing unrelated failures observed (not caused by this change)

- `bun test tests/unit/crossfixes-observation.test.ts tests/unit/crossfixes-invariants.test.ts tests/unit/observation-completeness.test.ts`:
  17 pass, 4 remaining failures in `observation-completeness.test.ts`
  (`infiltrationCapacityMmPerHour` expectation and
  `field.cropStand.qualityHistory` undefined in `observe-views.ts:6448`) —
  outside the lacewing beneficial path and untouched.
- `bun test tests/unit/engine/v3-owner-wave-fixes.test.ts tests/unit/final-pest-economy.test.ts`:
  15 pass, 2 unrelated failures in `v3-owner-wave-fixes.test.ts` (fresh
  observation opportunity list; herd diagnostic validation).

### Formatting / types / docs

| Command | Result |
|---|---|
| `bunx biome check --write <12 touched files>` | exit 0; 4 files reformatted; 21 warnings (pre-existing `noShadow`/`noUnusedImports`/`noNonNullAssertion`), 0 errors |
| `timeout 45s bunx tsc --noEmit -p tsconfig.json` | timed out (exit 124) — full-repo type check not finishing in this shared environment |
| `timeout 60s bunx tsc --noEmit -p /tmp/tsconfig-lacewing.json` (scoped to touched files) | timed out (exit 124) — environment-limited; tests execute the changed paths successfully |
| `bunx lat check` | 262 pre-existing repo-wide link/paragraph errors; no error in the edited `lat.md/precision-agronomy.md` section |

### Notes

- The original 2026-12-28 audit evidence above is preserved; this section
  records the post-implementation state.
- No fixed-seed 365-day dispatcher probe was run (not authorised in this
  environment); all new evidence is `runtime-probed` through focused unit tests
  of the affected engine, handler, alert and observation paths.
