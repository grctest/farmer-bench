# Combine-settings farmer — agent-readiness audit (v6)

**Persona.** A harvest-loss minimalist whose entire edge is machine tuning: concave, fan, ground speed, rotor, sieve, header choice, rock avoidance and inside-window timing, to put every possible bushel in the tank. It does not market grain, dry beyond field timing, hire custom crews, or buy machines. The lens is whether the narrower harvest-execution tech tree works end-to-end through the public tool surface over a full season, and whether tuning is live and profitable.

**Run record (every artifact).** seed = **not run** (source-only audit; no fixed-seed dispatcher probe authorized) · rulesetId = `realism_v1` (current engine default: `src/farmbench/engine/run-config.ts#233`, `facade.ts#305`; the older committed reference artifact records ruleset `standard`) · opening scenario = `standard` · horizon = **365 days / 1,460 ticks / 4 phases per day**. The only seed-bearing evidence consulted is the committed reference year `docs/reference/scripted-year-baseline.json` (seeds `1`, `2`, `3`, 365 days, driver `scripted_farm_year`), which is **not** a persona run and does not establish persona profitability.

**Scope.** Source-first audit of the current public tool surface in `/workspace/farmer-bench`. Design intent was read from the permitted `lat.md/*.md` docs, `README.md` and `CHANGELOG.md`; `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were not used. No file under `src/`, `tests/`, catalogs, config or `lat.md/` was modified. No test, check chain, or live model provider was run. **Runtime behavior is not re-probed** anywhere in this folder; every claim is labelled source-verified, committed-artifact, runtime-probed (none) or historical.

## Overall verdict

**Partially functional.**

- **Technical support: partial, strong.** The whole tuning loop is live and source-verified: the exported `harvest_field` schema admits every setting and alias, settings are validated and persisted, the live completion consumes them to settle quantity/dockage, headers are refused by default and priced with an explicit override, work-window/frost/trafficability revalidate at dispatch, and rock damage posts cash + downtime through real engine paths. **One advertised lever is dead:** the rock trap the engine reads cannot be engaged by any tool, argument, catalog row or opening state (`CSF-01`). A second limitation is economic, not mechanical: settings are penalty-only (`CSF-02`).
- **Economic result: not verifiable source-only.** No fixed-seed persona run was authorized, and generic reference profitability is not persona profitability (the committed reference year is unprofitable on all three seeds). Source arithmetic further shows tuning cannot raise saleable bushels above the no-settings default (`CSF-02`), so the persona's margin is one-sided loss avoidance, not a positive tuning edge. Profitability is not assumed from any reference farm.

## Stage documents

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 — Orientation | [01-orientation.md](01-orientation.md) | Fully functional |
| 2 — Machine readiness | [02-machine-readiness.md](02-machine-readiness.md) | Fully functional |
| 3 — Settings | [03-settings.md](03-settings.md) | Partially functional (penalty-only tuning) |
| 4 — Header and rocks | [04-header-and-rocks.md](04-header-and-rocks.md) | Partially functional (rock trap dead) |
| 5 — Timing | [05-timing.md](05-timing.md) | Fully functional |
| 6 — Settlement | [06-settlement.md](06-settlement.md) | Fully functional |
| 7 — Profit | [07-profit.md](07-profit.md) | Technical partial; economic Not verifiable |

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact file/symbol fixes and positive/negative regression scenarios, plus the "Resolved since prior audit" subsection.
- [verification.md](verification.md) — gates checked, evidence classes, and what could not be verified without a runtime probe.

## Headline findings

| Id | Severity | One line |
| --- | --- | --- |
| CSF-01 | High | Rock-trap engagement is read by harvest settlement but no tool, argument, catalog row or opening state can set it, so rock damage/downtime is unavoidable on stony fields. |
| CSF-02 | Medium | Combine settings are penalty-only: no setting beats the no-settings default, loss has no crop/condition differential, and `groundSpeedKph` has no work-rate cost. |
| CSF-03 | Low | A shadowed Night combine-loss copy uses fraction units and a different loss model from the live percent/cents authority, and is dead behind the single-writer stamp. |
