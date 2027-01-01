# Prompt: The combine-settings farmer

Audit report for `prompts/scenario-prompts/32-combine-settings-farmer.md`, re-derived from current source on 2026-12-29 by Particle 1 (free) via Agentastic.

## Verdict

**Fully functional (technical support, source-verified)**

- **Technical support: Fully functional** — every finding in the original audit (C32-F1, C32-F2, C32-F3, C32-F4, C32-F5, C32-R1, C32-R2) has been implemented and verified in this tree. The combine-settings loop now has a real tuning trade-off (tuned in-window setups beat the untuned default; faster ground speed shortens the order but raises rotor loss), the rock trap has a public writer and observation, queued orders re-validate the smoke/lightning window at activation, `configure_machine`'s exported schema admits its combine settings, header mismatch validation is no longer tautological, and combine loss has a single completion-time authority.
- **Economic result: Not verifiable (source-only)** — no fixed-seed 365-day dispatcher probe was executed. Source arithmetic now shows a positive tuned-vs-untuned payoff and a speed/time trade-off.

See `findings-and-fixes.md` → "Implementation status (2026-12-30)" for per-finding files, tests and evidence. The original audit evidence below is preserved unchanged.

## Evidence discipline

- Evidence class used throughout: **source-verified**. No `runtime-probed`, `committed-artifact` or `historical` claim is used as current proof.
- Probe parameters a future run must record (none executed here): `seed` = run seed (engine fallback `'farmbench'`), `rulesetId` = `realism_v1`, opening scenario = default starting farm, horizon = **365 days / 1,460 ticks** at 4 phases per day.
- No live model provider was invoked. No `bun test` or full check chain was run. No source, tests, catalog, config or `lat.md/` file was modified.

## Evidence summary

| Check | Result |
|---|---|
| Prompt-cited symbol anchors | 50 checked, 0 missing |
| Source files cited | all present |
| lat.md references | resolved |
| Runtime probe | not executed |
| Findings | 1 High, 2 Medium, 4 Low |

## Report contents

- [01-orientation.md](01-orientation.md)
- [02-machine-readiness.md](02-machine-readiness.md)
- [03-settings.md](03-settings.md)
- [04-header-and-rocks.md](04-header-and-rocks.md)
- [05-timing.md](05-timing.md)
- [06-settlement.md](06-settlement.md)
- [07-profit.md](07-profit.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Findings at a glance

| ID | Severity | Finding | Class |
|---|---|---|---|
| C32-F1 | High | Rock-trap state is read at harvest but no public tool or engine writer can engage it; every `stoneLoad > 0` harvest pays the 25,000¢ repair and 2-day downtime unless stones were picked first. | source-verified |
| C32-R2 | Medium | Combine settings are penalty-only: no in-bounds setting beats the no-settings default, and `groundSpeedKph` has no work-rate cost. | source-verified |
| C32-F2 | Medium | Queued/activated work orders do not re-validate the smoke/lightning work window; only booking and resume call the gate. | source-verified |
| C32-F3 | Low | `configure_machine` handler reads and persists the five combine settings but its generated exported schema does not declare them. | source-verified |
| C32-R1 | Low (reframed) | The shadowed Night combine-loss copy is a divergent second model; unreachable only because every harvest lot is stamped. | source-verified |
| C32-F4 | Low | `headerMismatchAtOrder` is called with every catalog machine id as `compatibleHeaderIds`, making the check a tautology. | source-verified |
| C32-F5 | Low | `get_machinery_status` does not publish `rockTrap`; `get_field_status` does not publish the harvest work-window verdict. | source-verified |

## Method

1. Read every non-test Markdown file directly under `lat.md/`, plus root `README.md` and `CHANGELOG.md`.
2. Walked the flow from `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas`/`availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants.
3. Searched every named helper for callers (including the Night aggregate copy) and recorded whether it is live, dead or divergent.
4. Checked success and rejection/rollback paths, schema parity, units, integer quantities, ID uniqueness, phase/horizon boundaries and persistence.
5. Did not execute a fixed-seed dispatcher probe (no operator authorization); runtime behaviour is recorded as not re-probed.
