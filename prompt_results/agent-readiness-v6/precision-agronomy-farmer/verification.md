# Verification — precision-agronomy farmer

## Method

Source-only re-derivation from direct reads of `src/` and `lat.md/` at HEAD `b22a8a34` (2026-11-28). Design docs read as the implementation map: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, plus the persona-focused `precision-agronomy.md`, `information-programs.md`, `crops.md`, `weather.md`, `spatial-realism.md`, `spatial-internals.md`, `land-water.md`, `compliance-trade.md`, `tool-domains.md`, `finance.md`. No `plans/`, `deferred/`, `lat.md/tests/**` or `.cache/**` used as authority. Root `README.md`/`CHANGELOG.md` read as dated context only.

## Evidence classes applied

| Class | Used for |
|---|---|
| source-verified | All findings and stage traces: direct symbol reads of current files. |
| committed-artifact | `lat.md` wiring claims, CHANGELOG remediation notes, catalog values. |
| runtime-probed | **None** — no authorized dispatcher probe. |
| historical | Earlier `agent-readiness-v6` folder, used only as a lead; every claim re-derived. |

## Recorded persona parameters

Seed `3`, ruleset `standard`, opening `default crop farm`, horizon `365 days (yearIndex 0)`. No `bun test`, no full check chain, no live model. No fixed-seed season executed.

## Source-derived arithmetic (not runtime proof)

- `strip-trials.ts:154-158`: with `durationYears = 1`, `startYearIndex = clock.yearIndex = 0`, the sole iteration is always skipped; `completedYears = 0`, mean/SE/CI null. This proves the in-season impossibility without a run.
- `certification` and other horizon arithmetic are outside this persona.
- `info-value.ts#infoValueToolEntries` description contains "descriptive only"; no ledger/scoring reference to the noise multipliers was found by direct grep.

## Re-check of each prior finding

| Prior ID | Current status | Basis |
|---|---|---|
| F08-01 strip-trial horizon | **Open** — unchanged at `strip-trials.ts:154-174` | source-verified |
| F08-02 advisory information spend | **Open** — no priced consumer found | source-verified |
| F08-03 no trial alert | **Open** — no trial alert source | source-verified |
| Prior imagery/sensor drift | **Resolved** — `imagery.ts#orderImagery` now multiplies by `weatherSensorMultiplier` (`b22a8a34`) | source-verified |

## Limits

No runtime success is asserted. Source reasoning establishes the trial-horizon impossibility and the advisory-only information seam; it cannot prove a dispatcher path succeeds, that information spending pays, or that a second season repeats economically. Economic verdict: **Not verifiable**.
