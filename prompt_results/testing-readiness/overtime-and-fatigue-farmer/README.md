# Testing prompt: The overtime-and-fatigue farmer

Audit report for `prompts/testing_prompts/30-overtime-and-fatigue-farmer.md`. Re-derived from the current tree on 2026-12-29 by source tracing plus a fixed-seed probe (seed `1`, catalog loaded, no live model provider, no full-season run).

## Verdict

**Resolved — every originally flagged labour-reality gap is now enforced and verified (2026-12-31; see [findings-and-fixes.md](findings-and-fixes.md) "Implementation status").**

The original audit found two High labour-reality gaps and three residual findings. All findings end in "Implemented and verified" except the explicitly out-of-scope `p2-capacity-night-controls` failures:

- Supported (original): `fatigueGainForHours` (`5*(hours-8)`, capped at 100), `NIGHT_FATIGUE_RECOVERY_POINTS` (`12`), the `90`-point availability cutoff in `workerAvailable`, the 1.5x daily shift cap, the onboarding ramp (14/16 days, 1.25x hours), and overhead-reserve subtraction from scheduler crew hours. All exercised paths reject an unavailable hand as designed.
- Fixed: (1) a hand booked at the maximum 12 h/day no longer plateaus at fatigue 88 — night recovery scales down with overtime and the hand crosses the 90 cutoff; (2) critical-chore pay is staged on the ticket until review, so skipping `verify_task` withholds that ticket's pay on the fail-closed Night; (3) `schedulableCrewSlots` honours reserve magnitude; (4) the onboarding ramp reaches `workerSkillFactor`; (5) the stale `p1-labor-review` payroll-basis test was repaired.
- Residual findings are in [findings-and-fixes.md](findings-and-fixes.md).

### Post-fix verification (2026-12-31)

- `bun test tests/unit/entity-readiness/workers-field-worker.test.ts` — 25 pass / 0 fail (includes new FW-11, FW-12, FW-13).
- `bun test tests/unit/engine/p1-labor-review.test.ts` — 5 pass / 0 fail.
- Probes rerun against the fixed tree: 12 h/day refuses on day 9 (`OPERATOR_EXHAUSTED`); a critical chore withholds 12,000c on the failure Night and `verify_task ok` releases it; a fresh skill-0.5 harvest factor is 0.788 vs 0.985 ramped.
- `lat check` reports no `machinery-labor` errors; `bunx biome check` reports 0 errors on the touched files.

## Fixed scenario

| Field | Value |
|---|---|
| Seed | `1` |
| Ruleset / config | `standard` (`buildStartingState(catalog)`) |
| Opening | Year 0, day 1; catalog loaded with `loadCatalogBundle()` |
| Worker | `W-F1` etc., role `field`, skill `1` or `0.5`, shift `8`, wage `2000c/h`; no-show probability pinned to `0` in the probe |
| Tools | `hire_worker`, `assign_task`, `verify_task`, `pay_payroll`, `get_action_capacity`, `manage_workforce` |
| Night pass | `createLaborSystem().run(state, { completedClock, seed: '1' })` |
| Provider | none |

## Evidence summary

| Check | Result |
|---|---|
| Pure fatigue / recovery / availability gates | `fatigueGainForHours`, `NIGHT_FATIGUE_RECOVERY_POINTS`, `workerAvailable` all match docs |
| 12 h/day consecutive run (30 days) | fatigue plateaus at 88; `workerAvailable` stays true (finding F1) |
| Unreviewed critical chore (single-day flow) | pay released on assignment Night; failed ticket never withholds (finding F2) |
| Unreviewed critical chore + next-day accrual | 16,000c withheld on Night 2 and released by `verify_task` (partial mechanism works) |
| Onboarding ramp | 16 days in calving/planting/harvest, 14 off-peak; 8 h request charged as 10 h; capacity factor 0.8 |
| Capacity ceiling / reserve | 13 h and 8+5 h refused with `OPERATOR_EXHAUSTED`; reserve 1.86 h leaves 11.535 crew-h; reserve 1,000 stops dispatch |
| Source symbol anchors | 16 checked, all present; 4 zero-caller helpers, 1 legacy (`schedulableCrewSlots`) noted |
| Existing targeted tests | 45 pass / 5 fail across four suites; all four capacity single-source tests pass; the 5 failures are outside this prompt's path (see [verification.md](verification.md)) |

## Report contents

- [verification.md](verification.md) — anchor ledger, probe outputs and test outcomes
- [01-fatigue-accumulation.md](01-fatigue-accumulation.md) — fatigue gain, night recovery and the 90 cutoff
- [02-pay-withholding-and-review.md](02-pay-withholding-and-review.md) — `settleWorkerPay`, fail-closed review and `verifyTask` release
- [03-onboarding-ramp.md](03-onboarding-ramp.md) — `onboardingRampDays` and the 1.25x hours factor
- [04-capacity-ceiling.md](04-capacity-ceiling.md) — `workerAvailable`, daily cap and scheduler reserve
- [05-no-free-skilled-work.md](05-no-free-skilled-work.md) — fatigued / unramped / unqualified hand behaviour
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with file/symbol-level fixes

## Method

- Evidence classes: `source-verified` for every cited anchor; `runtime-probed` for the fixed-seed engine/tool probe and the targeted existing tests.
- The probe ran in `/tmp` and left `src/`, tests, catalogs, config and `lat.md/` untouched.
- No gate was weakened, no golden file was edited, and no live model provider was invoked.

