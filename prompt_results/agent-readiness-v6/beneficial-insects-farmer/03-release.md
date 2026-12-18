# Stage 3 — Release

**Verdict: Partially functional.** The field release path pays, records, caps and discloses
correctly, and the under-cover path is wired to the same paid seam. Three source defects block
"fully functional": a lot-backed release keeps the lot's book value and leaves a zero-quantity
lot that shadows later releases (BI-01), under-cover release is gated to corn/soybean guilds and
is therefore dead for typical greenhouse crops (BI-02), and a release after `close_period`
becomes a harness fault (BI-03). Not runtime-probed.

Context (recorded, not run): seed `'1'`, ruleset `realism_v1`, opening `standard`, horizon 365
days / 1,460 ticks.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Exposed — one entry | `release_beneficials` (order 24.6, `field_work`, phase `M/A/E`, `field-work.ts:1721-1797`); `manage_greenhouse action=beneficials` (`greenhouse.ts:127-214`). `TOOL_BY_NAME` throws on duplicates (`registry.ts:908-917`). | source-verified | Pass |
| Schema aliases | field path reads `fieldId/field_id`, `beneficialId/beneficial_id`, `lotId/lot_id`; greenhouse path adds `beneficial` alias (`greenhouse.ts:136-141`). `beneficial` is correctly greenhouse-only: field-work fallback keys omit it. | source-verified | Pass |
| Invalid-ID fallback | empty call fails `VALIDATION_ERROR` at named paths (`REQUIRED_TOOL_ARGS.release_beneficials:563-566`); unknown id → `UNKNOWN_PRODUCT` (`field-work.ts:1738`). | source-verified | Pass |
| Reachable — no hidden state gate | no `available`/`prerequisite` on either entry; phase `M/A/E`; cash ≥ per-acre cost; compatible crop; under cover requires `manage_greenhouse action=enable` first (`ENABLING_TOOL_REQUIRED`, `greenhouse.ts:157-168`). | source-verified | Pass |
| Executed — dispatcher → handler → engine | `invokeTool` (`dispatcher.ts`) → `releaseBeneficials` (`beneficials.ts:129-217`) / `releaseGreenhouseBeneficials` (`greenhouse-climate.ts:612-642`). | source-verified | Pass |
| Cash posting | one balanced `crop_protection` debit / `cash` credit for `field.acres × profile.costCentsPerAcre` (`beneficials.ts:168-197`); finance cash re-derived from ledger (`:211-214`). | source-verified | Pass |
| Bounded dated record | `untilDay = min(365, day + persistenceDays − 1)`, `releasedYearIndex`, globally unique id via `uniqueBeneficialReleaseId` (`beneficials.ts:175-184`). | source-verified | Pass |
| Duplicate + cap | same-day duplicate → nested `DUPLICATE_RELEASE` (`field-work.ts:1745-1759`, `greenhouse.ts:169-181`); active-before cap = 6 (`beneficials.ts:148-154`, `greenhouse.ts:182-191`). | source-verified | Pass |
| Under-cover prerequisite | greenhouse climate must exist or `ENABLING_TOOL_REQUIRED` with `requiredAction: 'enable'` (`greenhouse.ts:157-168`). | source-verified | Pass |
| Lot book value / shadow lot | `consumeBeneficialLot` keeps `valueCents` and the zero-quantity lot (`beneficials.ts:219-229`, `:156-167`); NAV sums `lot.valueCents` (`scoring.ts:771-775`). | source-verified | **Fail (BI-01)** |
| Greenhouse crop fit | `beneficialTargetsCrop` gate rejects tomato/cucumber/etc. `INCOMPATIBLE_BENEFICIAL` (`greenhouse.ts:150-156`, `beneficials.ts:315-322`). | source-verified | **Fail (BI-02)** |
| Guard path after close | `releaseBeneficials` has no `ledger.closed` check; `postLedgerEntry` throws plain `TypeError` (`ledger.ts:162-167`) → `HARNESS_ERROR` (`tool-codes.ts:1017-1030`, `dispatcher.ts:1558-1568`). | source-verified | **Fail (BI-03)** |

## Complete trace

| Trace element | Reading |
| --- | --- |
| Tool / exact schema | `release_beneficials`: `field_work`, `M/A/E`, required alternatives `fieldId/field_id`, `beneficialId/field_id`… precisely `beneficialId/beneficial_id`; optional `lotId/lot_id`. `manage_greenhouse`: `field_work`, `M/A/E`, action branch `beneficials`, aliases `beneficialId/beneficial/beneficial_id`, `fieldId/field_id`, `lotId/lot_id` (handler reads them, dispatch validation admits them via the broad key set). |
| Registration / availability predicate | `fieldWorkToolEntries` (`field-work.ts`), `greenhouseToolEntries` (`greenhouse.ts:40-285`); folded into `TOOL_REGISTRY` (`registry.ts:844`), admitted by `providerVisibleTools` (`:968`) and `availableToolsForState` (`:1054`). Both are provider-visible, not placeholders. |
| Handler | `release_beneficials.invoke` (`:1730-1797`) → `releaseBeneficials`; `manage_greenhouse invoke` `beneficials` case (`:127-214`) → `releaseBeneficials` then `releaseGreenhouseBeneficials`. |
| Engine mutation | `releaseBeneficials`: field record `[...active, release]`, inventory lot decrement, ledger posting, cash re-derivation (`:198-216`). `releaseGreenhouseBeneficials`: dated records + counter, `costCents: 0` (`greenhouse-climate.ts:625-642`). |
| Scheduler / Night caller | none at release time; `advanceGreenhouseNight` (`greenhouse-climate.ts:426-514`, called from `labor-system.ts:544`) recomputes the under-cover counter from dated records each night. |
| Persisted state / invariants | `FieldState.beneficials` + `GreenhouseClimateState.beneficialReleases/beneficialReleaseRecords` (`state/field-state.ts:64-65`); active-cap, unique ids, date bounds (`invariants-extra.ts:485-513`, `:1157-1168`). |
| Observation / alert | release result includes `costCents`, `priceBasis: 'per_acre'`, `acres`, `releaseId`, `lotId`, `provenanceId`, and a `suppression` figure from `cropRelevantBeneficialSuppression` (`field-work.ts:1771-1795`); greenhouse result includes `costCents` and `beneficialId` (`greenhouse.ts:207-213`). |
| Ledger / NAV settlement | one posting at release; no `inventory` credit / expense for a consumed lot (BI-01); NAV inventory doubles the retained lot value (`scoring.ts:771-775`). |
| Exact source symbols | `src/farmbench/engine/beneficials.ts#releaseBeneficials`, `#consumeBeneficialLot`, `#isActiveBeneficialRelease`, `#beneficialReleasedToday`, `#uniqueBeneficialReleaseId` (re-export via `core/ids.ts`), `src/farmbench/engine/greenhouse-climate.ts#releaseGreenhouseBeneficials`, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries`, `src/farmbench/engine/ledger.ts#postLedgerEntry`. |

## What source proves

- Payment is engine-derived, not caller-controlled: `costCents = max(1, round(acres × costCentsPerAcre))`
  (`beneficials.ts:168-171`), so a caller cannot name its own price.
- The cap counts active records only, so a retired six-release season does not lock the next
  season (`beneficials.ts:149-154`, `invariants-extra.ts:488-493`).
- The under-cover path is *paid*: it calls `releaseBeneficials` first and only then bumps the
  free greenhouse counter (`greenhouse.ts:193-213`). The counter itself is `costCents: 0` and is
  not a purchase of an insect guild — it reduces a humidity-driven disease factor
  (`greenhouse-climate.ts:214`), which is why BI-02 is about crop fit, not about the counter being
  inert.
- Cash and lot consumption are non-atomic in the returned state only in the sense that the lot's
  value is untouched; the invariant hub does not check ledger-`inventory` vs lot agreement.

## Negative / guard checks

- Unknown field → `UNKNOWN_FIELD`; no crop → `NO_ACTIVE_CROP`; incompatible →
  `INCOMPATIBLE_BENEFICIAL`; cap → `RECORD_CAP_EXCEEDED`; named lot missing or empty →
  `INSUFFICIENT_INVENTORY`; cash short → `INSUFFICIENT_FUNDS`; same-day repeat → nested
  `DUPLICATE_RELEASE`. All are registered in `tool-codes.ts`.
- A closed ledger is the one rejection that degrades to a harness fault (BI-03).

## Findings touching this stage

BI-01 (Medium), BI-02 (Medium), BI-03 (High), BI-06 (Low).
