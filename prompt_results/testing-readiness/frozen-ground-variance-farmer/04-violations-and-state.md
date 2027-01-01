# Breach is committable but costly, and state stays valid

## Scope

The spread may post, but efficacy drops and a violation is recorded once; a breach leaves a valid, recorded state.

## Design anchor

- `lat.md/environmental-systems.md#Manure application` — "free will with fines": a breach stays committable but cuts efficacy and records a violation for the inspection lottery.
- `lat.md/compliance-trade.md#Compliance filings` — violation recording, inspection lottery, penalties.
- `lat.md/scoring.md#NAV and outcomes` — penalised outcomes score through NAV (fines via `fines` ledger; soil quality through reduced N/P/K).

## Source path

- `src/farmbench/engine/compliance.ts#recordViolation` (line 1122) — appends to `extendedSystems.compliance.violations`, `inspected: false`.
- `src/farmbench/engine/finance/compliance-night.ts#inspectionLotteryNight` (line 14) — 10% nightly per uninspected violation (escalating with repeats); fines from `INSPECTION_FINE_CENTS`.
- `INSPECTION_FINE_CENTS` (`compliance.ts:870`): `manure_window` 10,000 c; `manure_frozen` 7,500 c; `manure_runoff` 5,000 c.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (line 256) → `assertManureApplicationRecords` (`state/manure-invariants.ts:27`); `manureVariances` validated in `state/invariants-extra.ts:3286`.
- `src/farmbench/engine/community.ts` — `manure_*` violations raise odour/runoff nuisance signals.

## Runtime observations

| Scenario | Post code | New violation records | State invariant |
|---|---|---|---|
| A — caller variance only | `OK` | `VIOL-0-350-1` `manure_window` | valid |
| B — state variance, clean soil | `OK` | none | valid |
| C — state variance, frozen soil | `OK` | `VIOL-0-350-1` `manure_frozen` | valid |
| D — setback breach | `OK` | `VIOL-0-350-1` `manure_runoff` | valid |
| E — late incorporation | `OK` | `VIOL-0-350-1` `manure_runoff` | valid |
| F — combined setback + late | `OK` | `VIOL-0-350-1` and `VIOL-0-350-2`, both `manure_runoff` | valid |

- Every breach remained committable (`code: OK`), reduced `efficacyFactor`, and left a state that passed `assertStateInvariants`.
- The persisted application record carries `efficacyFactor` and `setbackBreach`/`setbackWarnings` so the reduction is auditable.
- Stored violation entries are `inspected: false`, so they enter the nightly inspection lottery: base fine exposure 10,000 c (`manure_window`), 7,500 c (`manure_frozen`) or 5,000 c per `manure_runoff`, plus repetition multipliers. The same `manure_*` signals raise the nightly nuisance complaint magnitudes.

## Result

- "Breach is committable but costly" holds: the act posts, efficacy drops, and the violation is recorded and priced.
- **Observation (low):** a single spread that trips two runoff rules records two separate `manure_runoff` violations (scenario F), so "recorded once" holds per rule cut, not per application. See [findings-and-fixes.md](findings-and-fixes.md) F2.

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: committable + costly + invariant-valid; PASS (with F2 note)


## Post-fix status (2026-12-31)

- F2 implemented: `applyManure` accumulates every runoff cut and records one
  `manure_runoff` violation per application (with a combined `reason`). Scenario F
  now shows a single `VIOL-0-350-1` while `efficacyFactor` stays `0.35`.
- The same single-record accumulation now applies in `applyFinishedCompost`.
- Re-verified by `probes/probe-frozen-ground-variance.postfix.seed1.ts` (scenario F)
  and `tests/unit/manure-variance-runoff-dedupe.test.ts`.
