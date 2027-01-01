# 1. Orientation

> **Remediation status (2026-12-31): fully functional.** `maxColonies` is now published (HNY-11), observation bloom uses the seam field (HNY-15), and the `manage_bees` provider schema admits the platform arguments (HNY-08). The text below is the original 2026-12-28 audit snapshot.

**Stage verdict: partially functional** — every read the persona needs exists and is state-derived, but
`get_apiary_quality` hides `maxColonies` (HNY-11) and the observation's bloom booleans use the calendar
(HNY-15); the provider schema for `manage_bees` is incomplete (HNY-08).

## Evidence matrix

| Gate | Public tool / action | Schema / registration | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_apiary_quality` | `foundation.ts` order 133, domain `apiary`, phase `*`; read-only; input schema admits `colonyId`/`colony_id` | `foundation.ts` `get_apiary_quality` branch at line 1257 | read-only | none | reads `apiary`, `apiaryContracts`, `apiarySeams` | returns per-colony grade, health, mite, standing, split, winter risk, forage, water, varroa | none | `apiaryQuality`, `apiaryQuality` | source-verified |
| Exposed | `get_bee_treatment_guard` | `bees.ts` order 41, domain `bees`, phase `*`; input schema admits `colony_id`, `supers_on` | `bees.ts` inline invoke | read-only | none | reads `apiary`, `honeyWithdrawalUntilTick` | `miteLevel`, `healthPct`, `honeyKg`, `supersOn`, `condemns`, `inWithdrawal`, `honeySaleBlocked`, `lotHoldActive`, `enablingTool` | none | `bees.ts#beesToolEntries` | source-verified |
| Exposed | `manage_bees` `inspect` | `apiary.ts` order 82, domain `apiary`, phase `M/A/E`; provider schema 72 props (missing `site`, `quantityKg`, `quantityL`, `distanceKm`, `force`, `smokeIndex`, `actionId`) | `registry-livestock-bees.ts#manageBees` → `manageBeesCore` inspect branch | read-only | none | reads `apiary`, `apiarySeams`, `fields`, `events` | returns each entry plus `projection` (forage, bloom, grade) and `condition` | none | `forageReadoutFor`, `apiaryObservationProjection` | source-verified |
| Reachable | `get_observation` | `observe` tool; always available | `observe.ts#buildObservation` | read-only | runs after every tick | `ApiaryObservation` from `projectApiaryBlocks` (`observe-views.ts:6676`) | apiary array (health, honey, water, contract, winter risk, hold countdown) + `apiaryAlerts` merged at `observe-views.ts:7628` | none | `observe.ts#buildObservation`, `bees.ts#apiaryAlerts` | source-verified |
| Reachable | `get_profit_levers` | `profit-levers` order 41; `bees`/`pollination_contract` levers | `profit-opportunities.ts#opportunityAvailabilityReport` | read-only | none | `bees` requires `state.apiary.length > 0`; `pollination_contract` requires a pollination-sensitive stand and a beekeeper neighbour | opportunity availability + `enablingTool` | none | `profit-opportunities.ts` lines 152, 563, 765, 846 | source-verified |
| Observable | alerts | n/a | `bees.ts#apiaryAlerts` (water, health, mite, smoke, siting, queen, feed ETA, withdrawal, dearth, split) | none | called from `observe-views.ts:7628` | thresholds read persisted colony state | each alert carries severity + `enablingTool` | none | `bees.ts:943` | source-verified |

## Trace detail

- **Colony strength / mite / withdrawal**: `get_apiary_quality` returns `healthPct`, `population`,
  `honeyKg`, `miteLevel`, `queenStatus`, `honeyWithdrawalUntilTick`, `honeyWithdrawalActive`,
  `varroaSeasonFactor`, `miteDynamics` (`foundation.ts:832-940`). `manage_bees inspect` returns
  `projection` (seam-field bloom, forage index, grade) plus `condition`; `get_bee_treatment_guard`
  publishes `condemns` and the forced-treatment standing hit before the call.
- **Split readiness / winter risk**: `splitGate` (`apiary-gates.ts:104`) feeds every read —
  `apiaryAlerts` (bees.ts:1055), `get_apiary_quality` (foundation.ts:882), `observe-views.ts:6790`
  and the split handler (`registry-livestock-bees-actions.ts:1033`). `deriveWinterRisk`
  (`bees.ts:342`) appears in `get_apiary_quality` and `observe-views.ts:6792`.
- **Bloom calendar**: `APIARY_BLOOM_CALENDAR` reaches observation via `bloomCalendar`
  (`observe-views.ts:6834`) and `apiaryBloomActive` (`bees.ts:736`). The observation
  `inBloom` and `forageGates.bloom` use the calendar, not the seam field (HNY-15).
- **Buyer standing**: `derivedApiaryBuyerStanding` (`specialty-contracts.ts:137`) is
  derived from settled contracts, missed contracts, residue flags and seam penalties; it is
  projected in `get_apiary_quality` (`buyerStanding`) and the observation (`buyerStanding`
  band only).
- **Enabling tools**: `get_profit_levers` exposes `bees` → `manage_bees` and
  `pollination_contract` → `manage_bees`; every alert that needs work carries an
  `enablingTool`. `get_bee_treatment_guard` returns `enablingTool` for both the safe case and
  the condemned-honey case.
- **Hidden state**: the 30-colony `max_colonies` cap is only in the `CAPACITY_EXCEEDED`
  payload (HNY-11); the `manage_bees` provider schema does not show `site`, `quantityKg`
  or `quantityL` (HNY-08).

## Status

- Exposed: **partial** (HNY-08 schema gap).
- Reachable: **yes** (all tools are always-on; `get_profit_levers` gates levers on state).
- Executed: **yes** (pure reads, no state changes).
- Effective: **yes** (all readouts derive from persisted state).
- Observable/recoverable: **yes** (alerts name the enabling tool; HNY-11/HNY-15 noted).
- Settled/durable: n/a (read-only).
- Evidence class: `source-verified`; no runtime probe.

