# Stage 1: Orientation — beneficial-insects-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

Discovering target guilds, field pressure, active releases, remaining persistence and the next enabling tool from public reads rather than hidden constants.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Read surface | `buildObservation` publishes a `v6` block with `catalogues.beneficials` (id, targets, efficacy, cost/acre, persistence) and `enablingTool: 'release_beneficials'` | source-verified |
| Static authority | `BENEFICIAL_PROFILES` is the single source for those catalogue rows | source-verified |
| Field projection | `fieldDecisionProjection.beneficialReleases` uses `activeBeneficialReleaseView` with id, targets, `daysRemaining`, suppression and enabling tool | source-verified |
| Pest pressure | Pests/observability reads publish field pressure; release suppression is not published as hidden truth | source-verified |
| Freshness | Active view uses `isActiveBeneficialRelease` (same predicate as settlement), so expired records disappear | source-verified |
| Dispatcher | Reads are phase `*` and `readOnly`; `providerVisibleTools` includes them | source-verified |
| Ledger / NAV | Reads post nothing | source-verified |

## Positive path

An agent lists the four beneficials with targets/cost/persistence and reads each field's active releases and days remaining before spending.

## Negative / guard path

A field with no release publishes an empty active list and no suppression claim. The prior v6 finding that no public read exposed profiles or active releases is **closed**.

## Exact source citations

- src/farmbench/engine/observe.ts#buildObservation#catalogues
- src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection
- src/farmbench/engine/beneficials.ts#activeBeneficialReleaseView#isActiveBeneficialRelease#BENEFICIAL_PROFILES

## Evidence labels

**source-verified** for all rows; prior report **historical**. No **runtime-probed** claim.

## Stage-specific findings

None open at this stage.
