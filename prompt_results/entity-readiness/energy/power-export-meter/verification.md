# Verification - power export meter

## Batch rules observed

- Only `/workspace/farmer-bench` was read; only the target folder and `_rerun/completed.log` were written.
- No permission request; no interactive input.
- No test suite, check chain, `lat check`, dispatcher probe or model provider was run. Runtime behaviour is **not re-probed**.
- Source, tests, catalogs, configuration and `lat.md/` were not modified.
- The older run in the target was replaced.
- No EIO occurred on the paths read.

## What was read

- Design docs: `lat.md/enterprise-economics.md`, `weather.md`, `land-water.md`, `scoring.md`, `finance-night.md`, `environmental-systems.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`; `CHANGELOG.md`.
- Source: `engine/power-scaled` files: `engine/power-system.ts`, `engine/diversified-enterprises.ts`, `engine/scoring.ts`, `engine/observe-views.ts`, `engine/observe.ts`, `engine/tick.ts`, `engine/state/invariants-extra.ts`, `engine/profit-opportunities.ts`, `tools/registry/diversification.ts`, `tools/registry/operations.ts`, `tools/registry.ts`, `tools/input-schema-fallbacks.ts`, `tools/tool-codes.ts`.
- Tests as artifacts only: `tests/unit/energy-fixes-export.test.ts`, `tests/unit/engine/enh-energy-lifecycle.test.ts`.

## Prompt statement vs current source (drift notes)

| Prompt statement | Current source |
|---|---|
| Power-continuity NAV bucket "no producer" | An opt-in producer exists (`applyPowerAvailabilityBucket`); default neutral; not credited to the meter. |
| "Treat any claim that the meter is a purchasable asset or a converted field as the finding" | No such claim exists in source; `ENERGY_TECHNOLOGIES` is `['solar','wind']` and no meter purchase tool exists. |
| Below/above-floor price counterfactual | The *price* is constant (no catalog threaded); the *kWh* varies with the season. Recorded as EN-PE-06. |

## Evidence classes

- **source-verified:** all stage content.
- **committed-artifact:** test files, as dated evidence.
- **runtime-probed:** none.
- **historical:** prior ids for resolved items.

## Stage verification

| Stage | Verdict | Basis |
|---|---|---|
| 1 Identity and metering authority | Fully functional | constants, state, helpers, no meter-asset claim |
| 2 Meter crediting from upstream site | Fully functional | one upstream authority, once per site-year, caller-proof |
| 3 Quote and price authority | Fully functional | state meter, integer, ignores caller price |
| 4 Settlement and once-only posting | Fully functional | ledger once key, duplicate and lien paths |
| 5 Enabling tools and phase gates | Fully functional | phase gating, upstream enabling tool, non-destructive refusal |
| 6 Outage and grid interaction | Fully functional | grid gate, bounded outage, Night decay |
| 7 Observation and alerts | Partially functional | fields disclosed; no prompt/deadline; quote unsettleable |
| 8 Failure modes and recovery | Fully functional | every enumerated refusal specific and non-destructive |
| 9 Profit, invariants and repeatability | Partially functional | meter-cash identity and invariants hold; receivable not in NAV |

## Limitations

- No executed run: no claim about dispatcher success or a seed's kWh. All figures are arithmetic on source constants.
- The exact provider key set for the schema-less export tools is derived from `registry.ts` logic, not observed; the committed `markets-43.json` predates the narrowing.
- The NAV-omission finding is a source-reading claim (no meter reference in `scoring.ts`), not a measured score difference.
