# Stage 5 - Penalties

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Partially functional.** Pathogen/weed rotation pressure, interval penalties and the continuous-corn harvest ceiling are live and reach quality and yield. Two rotation multipliers stack on zoned fields with no guard against double counting, and the root-crop interval is only visible as an advisory reason.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Effective | refined rotation quality | - | `refinedRotationQualityFactor` | quality factor | agronomy tick | fieldHistory | - | yield | `src/farmbench/engine/crop-quality.ts:640-673`; `agronomy.ts:1992` | source-verified |
| Effective | pathogen pressure | - | `rotationPathogenPressure` | -8%/unit | agronomy | host groups | - | quality | `crop-quality.ts:1685-1714` | source-verified |
| Effective | weed pressure | - | `rotationWeedPressure` | -4%/unit | agronomy | history | - | quality | `crop-quality.ts:1715+` | source-verified |
| Effective | zone penalty | - | `zonedRotationPenaltyFactor` | acre-weighted | agronomy tick | zoneHistories | - | quality | `field-history.ts:554-577`; `agronomy.ts:1996` | source-verified |
| Effective | continuous corn | - | `continuousCornFactorForHistory` | yield ceiling | harvest completion | fieldHistory | - | yield | `yield.ts:62-87, 75-86`; `crop-completion-harvest.ts:604-609` | source-verified |
| Effective | root interval | `ROTATION_INTERVAL_YEARS` | `rotationAcceptance` | advisory only | - | - | reasons | - | `crop-quality.ts`; `field-history.ts:164-205` | source-verified |
| Parity | field vs zone | - | merged fieldHistory | - | - | `withFieldZoneHistories` | - | - | `field-history.ts:609-644` | source-verified |

## Trace

- `refinedRotationQualityFactor` multiplies quality by pathogen and weed pressure terms from the field history (`crop-quality.ts:640-673`), and the agronomy tick applies it together with the acre-weighted zone penalty and alfalfa stand age to `managementQuality` (`agronomy.ts:1992-2008`).
- `continuousCornFactorForHistory` is applied inside `harvestedYield` when rotation context is supplied; the live harvest and observation calls both supply it (`yield.ts:75-86`; `crop-completion-harvest.ts:604-609`; `observe-views.ts:2611-2616`). Prior R-02 is resolved at these symbols.
- Zone histories are mirrored into the legacy field series at commitment (`field-history.ts:609-644`), so the field-level pressure reads already include zone rows while the zone penalty is applied separately.

## Findings

- **RP-08 (Medium).** For a zoned field, `refinedRotationQualityFactor(fieldHistory,...)` reads the merged zone history and `zonedRotationPenaltyFactor` then applies per-zone interval penalties in the same `managementQuality` product (`agronomy.ts:1992-2008`). The two mechanisms overlap and no test or guard proves they are not double-charging the same tight rotation. Fix: document the intended split or derive the refined factor from a zone-neutral series.
- **RP-09 (Low).** Root-crop intervals appear only in advisory reasons; no settlement refuses or prices them unless strict rotation is requested (`field-history.ts:180-205`).
