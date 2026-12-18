# Deer (`deer`) — entity-readiness audit

- Prompt: `prompts/plan-prompt/wildlife-01-deer.md`
- Scope: the single vertebrate pressure `deer` (Deer; peak day 210, spread 150 days, vulnerable days 0–365, `0.045` damage/animal-day; hosts corn, soybean, alfalfa, wheat) and its controls.
- Basis: **source-first** against the current tree (`src/`, `lat.md/`, root `README.md`/`CHANGELOG.md`). No tests, no test harnesses, no full check chain, no live model/provider call, and no fixed-seed dispatcher probe were run. **No claim in this report is `runtime-probed`.**

## Persona and evidence framing (recorded, not executed)

| Item | Choice |
|---|---|
| Fixed seed | `wildlife-deer-audit-2026` (chosen for this audit; not executed) |
| Ruleset | `realism_v1` (the only ruleset from `src/farmbench/engine/run-config.ts#createRunConfig`, default difficulty/observability, non-strict `StrictPolicy`, `liveHazardTriggersEnabled` off) |
| Opening scenario | Default seeded opening farm from `createRun`; no `field.wildlife` seam at open; agent plants a deer-host crop (corn) in spring M/A/E, scouts near run day 210, compares threshold to control cost, installs a targeted control if justified, verifies damage at harvest |
| Horizon | One scored crop year, days 1–365 / 4 phases (`1,460` ticks); second season (days 366–730) considered for repeatability, marked **not re-probed** |

Evidence labels used throughout: **source-verified** (derived by reading current source/docs), **committed-artifact** (dated test/artifact evidence, not proof of today's behavior), **runtime-probed** (none in this audit), **historical** (prior report in this folder, used only as a lead).

## Overall verdict

**Partially functional.**

- **Technical support:** the deer loop is live at source. `WILDLIFE_PROFILES.deer`, the dedicated `wildlife` RNG stream, the triangular seasonal band, the economic-threshold floor, `wildlifeFieldFactor` folded into persisted stand quality at harvest, bounded controls with habituation/expiry, bounded noisy scouting and registered alerts are all wired with live callers. Two residual caveats keep it short of fully functional: the `get_wildlife_status` surface falls back to hidden seeded pressure on a stale sighting and publishes an exact `fieldDamageFactor` (WLD-DEER-01), and the payback guard prices the `0.18` damage cap rather than realized seasonal pressure (WLD-DEER-02). A third, localized drift is the unhonoured `enforcePayback` alias (WLD-DEER-03).
- **Economic viability:** **not verifiable from source alone** and not proven by any seed here. Source arithmetic shows the payback estimate overstates avoidable deer damage (see `verification.md`), so deer-control profitability is not established. No runtime year was reconciled and no second season was replayed.

## Stage index

| # | Document | Verdict |
|---|---|---|
| 1 | `stage-01-identity-profile.md` | Fully functional |
| 2 | `stage-02-seeded-pressure.md` | Fully functional |
| 3 | `stage-03-threshold-floor.md` | Fully functional |
| 4 | `stage-04-live-damage.md` | Partially functional (WLD-DEER-01) |
| 5 | `stage-05-control-install.md` | Partially functional (WLD-DEER-02, WLD-DEER-03) |
| 6 | `stage-06-observation-alerts.md` | Partially functional (WLD-DEER-01) |
| 7 | `stage-07-failure-modes.md` | Fully functional |
| 8 | `stage-08-profit-invariants.md` | Not verifiable (economics); technical support pass |

## Findings summary

| ID | Severity | Title |
|---|---|---|
| WLD-DEER-01 | Medium | Status tool falls back to hidden pressure on a stale sighting and publishes an exact damage factor |
| WLD-DEER-02 | Low | Payback guard prices the 0.18 cap × exposure days, not the per-day damage path |
| WLD-DEER-03 | Low | Advertised `enforcePayback`/`enforce_payback` alias is silently ignored by the install handler |

Details, exact file/symbol fixes and regression scenarios: `findings-and-fixes.md` (includes the "Resolved since prior audit" subsection).

Verification scope and limits: `verification.md`.
