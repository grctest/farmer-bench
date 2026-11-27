# Findings and fixes — weather-fly-lameness farmer

Severity scale: Critical > High > Medium-High > Medium > Low. IDs follow this scenario only.

## F-01 — Critical: fly/lameness/shear pressure is absent from observation and per-herd tool views

`buildObservation` (`src/farmbench/engine/observe.ts:667`, herd projection `:1283`) and `herdDecisionProjection` (`src/farmbench/tools/registry/foundation.ts`) publish `thi`, `windChillC`, `droughtForageFactor`, `predationRiskBand`, `processorPickupRisk`, `welfare` — but no `flySeason`, `flyWindowId`, `flyControlDay`, `lastFootbathOrdinal`, `footbathDueDays`, `shearReliefActive` or `shearReliefExpiry`. The only feedback is a night `HUSBANDRY_DISCIPLINE` notice (`livestock-tick.ts:571`) that lands after the penalty. **Blocks:** an agent cannot time any of the three husbandry tools before losses. **Fix:** add a `husbandry` sub-view to `herdDecisionProjection` with those fields plus `enablingTool: 'manage_livestock'`/`'dip_footbath'`; add a proactive alert in `environmentalReadinessAlerts` (`observe-alerts.ts:738`) on impending hot/wet days with an unstamped programme.

## F-02 — High: hygiene cannot relieve lameness

`programmePenalties` (`livestock-husbandry.ts:535-600`) gates lameness solely on `lastFootbathOrdinal` (`:575-588`); `checkBarnHygiene` (`predation.ts:407`) writes care/bedding/pest counters and feeds only disease introduction (`livestock-tick.ts:694`). **Blocks:** the persona's hygiene lever has no effect on the lameness it is meant to manage. **Fix:** pass a hygiene recency stamp into `programmePenalties` and grant a bounded discount (e.g. 0.1 health/day) when bedding and pest counters are clean.

## F-03 — High: no scenario driver or NAV counterfactual proves this lens profitable

`ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:6-12`) omits fly/lameness/shear; `lifecycle-drivers.ts` drivers never call `fly_control`, `dip_footbath` or `shear`. Reference profitCents seed 1 = −470,673 (`docs/reference/scripted-year-baseline.json`). **Blocks:** no fixed-seed year shows the strategy working. **Fix:** add a `fly_lameness` careful/control driver with a published NAV delta and a profitability-floor gate.

## F-04 — Medium-High: `dip_footbath` chemical is not expressible

The handler reads `chemical` (`registry-livestock-parasites.ts:186`), but `chemical` appears nowhere in `input-schema-fallbacks.ts` (`COMMON_TOOL_ARG_KEYS`, `V3_HANDLER_ARG_KEYS`, `ENV_READINESS_HANDLER_ARG_KEYS`), and `fallbackArgKeysFor('dip_footbath')` lacks it. **Blocks:** native tool callers cannot express rotation choice even though it changes `footbathRotationId`. **Fix:** add `chemical`/`product` to the fallback inventory or hand-write the action schema.

## F-05 — Medium: notice code has no enabling tool

`HUSBANDRY_DISCIPLINE` (`livestock-tick.ts:571`) is absent from `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts:1407-1432`), so surfaced notices lack `enablingTool`. **Fix:** map it to `manage_livestock`/`dip_footbath` by action.

## F-06 — Medium: shear relief window and advisory month list disagree

Engine relief is a 120-day stamp (`SHEAR_RELIEF_DAYS`, `livestock-husbandry.ts:1259`), while the tool advisory uses `SHEAR_HEAT_RELIEF_MONTHS = [6,7,8]` (`animal-care.ts:501`). **Fix:** derive the advisory from `shearReliefActive`/relief expiry.

## F-07 — Medium: health/condition not priced into NAV

`collectRawSums` values livestock at fixed `herd.valueCents` (`scoring.ts:392-395`) and `environmentalQualityBreakdown` (`:270-362`) has no herd line. **Fix:** add a signed herd-health/condition adjustment or lens counterfactual.

## F-08 — Low: small strike mortality band

Unmanaged sheep strike is 0.001 mortality/night (`livestock-husbandry.ts:568`), accumulated fractionally; at typical head counts a season costs a few head. **Fix:** calibrate against a published strike-loss band if the lens is to be consequential.

## Resolved since the prior audit

- Footbath stamp hardcoded to `null` → now `footbathOrdinalFor` reads real state (`livestock-husbandry.ts:110`) and `recordFootbath` writes it (`:133`); wired at `:266` and `registry-livestock-parasites.ts:210`.
- `+0.25/tick` recovery erased penalties → recovery now suppressed while `healthPenalty > 0` (`livestock.ts:263-271`) and penalties applied at `livestock-tick.ts:411-423`.
- Mortality floored away → fractional `tickMortalityDebt` (`livestock-tick-helpers.ts:437-455`).
- `shear_wool` dead lever → tool now registered (`crop-animal-expansion.ts:334`).

## Recommended fix order

F-01 → F-02 → F-03 → F-04 → F-05 → F-06 → F-07 → F-08.
