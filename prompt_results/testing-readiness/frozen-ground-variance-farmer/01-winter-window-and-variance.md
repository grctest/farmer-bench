# State-stamped winter variance

## Scope

Only a recorded variance from state may authorise a winter spread, not a caller string.

## Design anchor

- `lat.md/environmental-systems.md#Manure application` — "the winter ban applies only to liquid manure from a CFO above 500 AU … `manureVarianceActive` accepts only a state-issued `emergency_dnr_variance` stamped with the crop year — a caller boolean is ignored".
- `lat.md/compliance-trade.md#Compliance filings` — DNR variance documentation and violation recording.

## Source path

- `src/farmbench/engine/manure-application.ts#manureVarianceActive` (line 183) reads `state.extendedSystems.manureVariances` only.
- `src/farmbench/engine/manure-application.ts#issueManureVariance` (line 223) is the single writer; stamps `issuedYearIndex`/`issuedDay` from the run clock.
- `src/farmbench/engine/manure-application.ts#manureWinterSpreadAssessment` (line 281) requires `emergencyDnrVariance: true` (the resolved state flag), snow-covered (Dec 21–Apr 1) and frozen-ground (Feb 1–Apr 1) windows for liquid CFO > 500 AU.
- `src/farmbench/tools/registry/manure.ts#applyManure` (line 217): winter branch at lines 500–515, caller boolean echoed as ignored at lines 476–484.
- Tool routes: `apply_manure` (`registry/manure.ts:842`) and `issue_dnr_variance` (`registry/manure.ts:854`).

## Runtime observations (seed 1, day 350, 1,800 AU)

| Scenario | `winterRuleAssessment` | `efficacyFactor` | Violations | Ignored args |
|---|---|---|---|---|
| A — caller `emergency_dnr_variance: true`, no state record | `applicable: true, prohibited: true, reasons: ['frozen_ground'], emergencyVariance: false` | 0.5 | `manure_window` | `snowCoverCm`, `groundFrozen`, `emergencyDnrVariance` |
| B — `issue_dnr_variance` state record, soil +2 °C | `applicable: true, prohibited: false, emergencyVariance: true` | 1.0 | none | none |
| C — same state record, soil −1 °C | `applicable: true, prohibited: false, emergencyVariance: true` | 0.5 | `manure_frozen` | none |
| H — `issue_dnr_variance` with caller `yearIndex`/`kind`/etc. | variance `DNRV-0-0` stamped at day 350 | 1.0 | none | `yearIndex`, `year`, `day`, `kind`, `emergency_dnr_variance`; repeat call returns `ALREADY_CONTAINED` |

## Result

- A caller-attested variance is **rejected as authority**: it is echoed in `ignoredArgs`, the winter rule fires, `efficacyFactor` is halved and `manure_window` is recorded.
- A state-issued variance **does** lift the seasonal winter rule (`prohibited: false`, no `winter_rule` warning, full efficacy on unfrozen soil).
- **Gap (medium):** when the soil itself is frozen (`field.soil.temperatureC <= 0`), `applyManure` applies a separate unconditional 0.5 efficacy cut and records `manure_frozen` (registry lines 516–523) even while a state variance is active. The variance therefore does not fully authorise the frozen-ground spread. See [findings-and-fixes.md](findings-and-fixes.md) F1.

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Silent-success failures: 0
- Outcome: gate enforced; variance has a bounded effect (see F1)


## Post-fix status (2026-12-31)

- F1 implemented: `applyManure` now gates the `field.soil.temperatureC <= 0` cut on
  the state-resolved variance (`winterVarianceActive`), so scenario C returns
  `efficacyFactor: 1.0` with no `manure_frozen` violation. An unauthorised frozen
  spread still halves efficacy and records `manure_frozen`.
- Re-verified by `probes/probe-frozen-ground-variance.postfix.seed1.ts` (scenario C)
  and `tests/unit/manure-variance-runoff-dedupe.test.ts`.
