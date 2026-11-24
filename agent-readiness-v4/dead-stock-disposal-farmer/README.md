# Dead-stock and disposal farmer — agentic readiness audit (v4)

## Scope

One narrow strategy under seed 1: a mortality manager whose edge is prompt, legal dead-stock disposal that beats compounding charges and pathogen risk while respecting severity-scaled deadlines, across a full 365-day season through the public tool surface. It asks whether the disposal tech tree is exposed, reachable, and functional (real state mutation plus ledger settlement), not whether the whole farm works. Mortality prevention, disease treatment, predator control, marketing, home life, and succession are out of scope.

This is a current-state re-analysis of prompt 69. There is no v1 or v2 folder for this scenario; `agent-readiness-v3/dead-stock-disposal-farmer/` is the sole prior audit (twelve NEW findings DS-01…DS-12, three FIXED F-items, one still-open DS-12). CHANGELOG.md and `lat.md/agent-readiness.md` (V2 re-analysis, Post-v2, Final, V3 scenario sweep, V3 findings remediation) were consulted for post-v3 fixes; every finding was re-derived against current source.

## Method

1. Read the prompt in full, the v3 README and findings, and the V3-remediation/persona sections of `lat.md/agent-readiness.md` plus CHANGELOG.md.
2. Re-verified all findings by opening cited `src/...` files with current line numbers. `buildObservation` has since been split into `src/farmbench/engine/observe-views.ts` / `observe-alerts.ts`.
3. No disposal probe was re-run in v4; all statuses are **source-verified, runtime not re-probed** (v3 EIO-era probe results are historical context only). No live model provider was used.

## Fresh bottom line

**Three fixes landed, two are partial, seven remain open.** The observation gap is closed: `src/farmbench/engine/observe-views.ts:569-600` now builds a `disposal` slice with `deathDay`, severity-scaled `deadlineHours`, `daysSinceDeath`, `disposed`, and `enablingTool`, surfaced as `Observation.disposal` (`src/farmbench/engine/observe.ts:637-638`) — DS-03 FIXED. The "severity-scaled deadline" is now genuinely severity-scaled: `deadStockConditionSeverity(...)` feeds `deadStockDeadlineHours(severity)` in `src/farmbench/engine/livestock-husbandry.ts:1106-1110` — DS-07 FIXED. Disposal cost reporting now includes `methodCents` (`src/farmbench/tools/registry/animal-care.ts:344,405,413,495`) — DS-11 FIXED. Disposal method choice now posts a real fee (`predation.ts#chooseDisposalMethod:378-403` calls `pay(...)`) and the settling tool accepts a `disposalMethod` argument (`animal-care.ts:350`) — DS-06 FIXED-with-residual (the `render`→`renderer` alias is still missing).

Two partial items remain open: compounding now has an explicit opt-in flag `extendedSystems.enableDisposalCompounding` (`livestock-husbandry.ts:1157-1162`) but the default `standard` run is still a no-op — DS-01 still-open. Still fully open: care-less mortality writes no death movement in standard (DS-02); waste inspection and notice-to-comply helpers are still dead code (DS-04/DS-05); delay is still unpunished unless the agent calls dispose (DS-08); the compost gate/perverse risk trade remains (DS-09); spill deadline/liability remain unused (DS-10); and no profitability floor (DS-12, external). F-01…F-03 remain FIXED. No finding is NEW or REGRESSED.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| DS-01 | Critical | still-open (opt-in knob added) | Compounding/off-by-default on standard; opt-in `enableDisposalCompounding` now exists. |
| DS-02 | High | still-open | Care-less standard mortality writes no `death` movement; first carcasses invisible to clocks. |
| DS-03 | High | FIXED | Disposal deadline/clock now surfaced in `Observation.disposal`. |
| DS-04 | High | still-open | Waste inspection helpers have no live caller or tool. |
| DS-05 | Medium | still-open | Notice-to-comply fine helpers unreachable. |
| DS-06 | Medium | FIXED (residual) | Method choice now posts a fee and is accepted by settling tool; `render` alias missing. |
| DS-07 | Medium | FIXED | Deadline now derived from carcass severity, not hardcoded 0.5. |
| DS-08 | Medium | still-open | Delay unpunished unless `dispose` called; late fine flat. |
| DS-09 | Medium | still-open | Compost gated on fresh bedding and raises predation risk. |
| DS-10 | Medium | still-open | Spill deadline/rider liability not consulted. |
| DS-11 | Low | FIXED | `methodCents` now disclosed alongside `costCents`. |
| DS-12 | High | still-open (external) | No profitability floor; seed-1 reference unprofitable. |
| F-01…F-03 | — | FIXED | Schema args, unique notices, predation death movements still hold. |

## Document map

- `stage-1-orientation.md` — mortality events and undisposed stock (DS-02/03).
- `stage-2-deadlines.md` — severity-scaled deadlines and fines (DS-07/08).
- `stage-3-method-choice.md` — methods, cost, pathogen trade-offs (DS-06/09/11).
- `stage-4-compounding.md` — nightly compounding to cap (DS-01).
- `stage-5-pathogen-risk.md` — outbreak risk and multiplier (DS-01/04).
- `stage-6-inspection.md` — waste inspections and notices (DS-04/05/10).
- `stage-7-profit.md` — reward vs cosmetic disposal (DS-12).
- `findings-and-fixes.md` — severity-ranked findings, exact fixes, v3 closure list.

## Severity legend

- **Critical** — core edge cannot function on the default public run.
- **High** — whole stage unreachable, invisible, or without live settlement.
- **Medium** — mechanic exists but miscalibrated, dead-coded, or partly wired.
- **Low** — agent-facing reporting/UX defect that does not block the loop.
- **Status** — `FIXED` = prior finding closed by an applied post-v3 fix (residual noted); `still-open` = confirmed current; `NEW`/`REGRESSED` = surfaced or worsened in v4.
