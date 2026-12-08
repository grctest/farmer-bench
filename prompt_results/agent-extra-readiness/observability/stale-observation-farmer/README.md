# Stale-observation farmer audit

Lens: can an AI agent distinguish a fresh reading from a stale one before acting, through the public tool surface over a 365-day season?

- Prompt: `prompts/extra-prompts/observability/09-stale-observation-farmer.md`
- Fixed setup: seed 42 (source audit; the prompt suggests `--seed 1` for a dispatcher probe), current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime: **not re-probed** (no dispatcher probe authorized, no model provider, no test/check chain run). Evidence is source-verified and committed-artifact/historical.

## Overall verdict

**Partially functional -> Partially functional (unchanged).** The freshness primitives are live and correct at their boundaries: `infoNotExpired` is inclusive and has many live callers, `offsetInfoDays` has a live caller, `imageryAlerts` fires *before* as well as after expiry and names `order_imagery`, and `sensorNoiseMultiplier` reaches installed sensors (including imagery confidence). The loop is not fully functional because retained imagery orders are never pruned, so once twelve orders exist a stale reading can no longer be refreshed even though the alert keeps telling the agent to order. The enhancement pass adds three surface defects: year-end orders are rejected by an invariant that compares day-of-year across a year wrap, the apply tool discards the engine's enabling-tool data, and the status `stale` count includes not-yet-stale readings.

## Enhancement pass

Re-verified against current `src/farmbench` (source-verified only; runtime not re-probed). Counts: **3 confirmed / 1 corrected / 0 invalidated / 3 new**. Findings: [findings-and-fixes.md](findings-and-fixes.md#enhancement-pass-summary). The verdict is unchanged because the refresh dead-end (F-09-01) still stands; F-09-02 was downgraded to Low and NEW-01/02/03 were added.

Technical result: staleness is detectable and dated, but the refresh path can dead-end.
Economic result: not measured here (no live season run); the mechanic is not purely cosmetic because prescriptions consume fresh readings.

## Document index

| File | Stage |
| --- | --- |
| [stage-1-tool-exposure.md](stage-1-tool-exposure.md) | Imagery order/prescription tools registered and callable |
| [stage-2-date-arithmetic.md](stage-2-date-arithmetic.md) | `infoNotExpired` / `offsetInfoDays` |
| [stage-3-reading-validity.md](stage-3-reading-validity.md) | `validUntilDay` from ordered date and revisit band |
| [stage-4-stale-alert-timing.md](stage-4-stale-alert-timing.md) | `imageryAlerts` timing |
| [stage-5-enabling-tool.md](stage-5-enabling-tool.md) | Stale reading names the refreshing tool |
| [stage-6-sensor-noise.md](stage-6-sensor-noise.md) | `sensorNoiseMultiplier` reaches a sensor and confidence |
| [stage-7-action.md](stage-7-action.md) | Refresh / apply a fresh reading and settle |
| [stage-8-evidence-settlement.md](stage-8-evidence-settlement.md) | Fixed-seed year produces distinguishable freshness evidence |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings |
| [verification.md](verification.md) | What was verified and what was not |

## Design sources read

- `lat.md/information-programs.md#Information dating`
- `lat.md/crops.md#Precision imagery and decision support`
- plus the remaining non-test `lat.md` docs and root `README.md`.
