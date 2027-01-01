# The night-asset-effects farmer

Audit of FarmBench under one narrow systems lens: **powered, serviced capital
automation assets apply their Night effect and wear once per Night** through the
public tool surface and the 365-day season.

Prompt: `prompts/extra-prompts/operations/15-night-asset-effects-farmer.md`.
Audit date: 2026-12-29. Re-derived from the current tree with fixed-seed
`--seed 1` dispatcher probes.

## Overall verdict

**Enforced — all findings from the 2026-12-29 audit are implemented and
verified (2026-12-31).** Powered, serviced capital automation assets apply their
Night effect and wear once per Night through the public tool surface and the
365-day season, with power, service and wear now observable on the status
surface.

- **F1 fixed and verified:** a rule-bound `generator_auto_transfer` wears once
  per carried outage Night (`probe-05` post-fix: `100 → 99.726027 → 99.452055`;
  one profile wear point). The regression test lives in
  `tests/unit/engine/enh-power-continuity.test.ts`.
- **F2 fixed:** a default `AUTO-<ruleType>` rule id no longer overwrites a
  differently bound same-kind rule; `set_automation` refuses with
  `VALIDATION_ERROR` and `conflictingRuleId`.
- **F3 fixed:** `get_power_status` publishes `seamPresent` and `assumedUp`, so
  an unmodelled power seam is distinguishable from a live grid.
- **F4 fixed:** `get_automation_status` publishes `lastNight`, `nightWears` and
  per-asset `woreThisNight` / `conditionWearThisNightPct`; the observation
  automation view mirrors the wear log.
- **F5 fixed:** every profile row publishes `wearPerNight` (100/365) and both
  wear writers (`useAutomationAsset`, `wearGeneratorSwitch`) read it.
- **F6 fixed:** `lat.md/scheduler.md` now describes `runNightAutomations` at
  the start of the Night scheduler pass, before carry-over and dispatch.
- **F7 fixed:** rule refusals no longer duplicate in the post-rule asset loop.
- **F8 fixed:** the previously stale unit fixtures now pass; F1's regression
  test was added.
- **Original audit evidence retained:** the stage documents below record the
  pre-fix state, and each probe's pre-fix `.out` is kept beside its post-fix
  `.after.out` (plus the new
  `probe-09-multiday-current.seed1.ts` short multi-day probe). The original
  audit findings F1–F8 are preserved in `findings-and-fixes.md`.


## Stage results

| Stage | Result | Evidence |
|---|---|---|
| [01 Orientation](01-orientation.md) | Partial — status, power and observation expose the fleet, but power and the Night log sit in different tools | `source-verified`, `runtime-probed` |
| [02 Asset profiles](02-asset-profiles.md) | Works — 9 live profiles govern rule kind, capital, maintenance, kW and scale; wear rate is a hard-coded 1 | `source-verified`, `runtime-probed` |
| [03 Power gate](03-power-gate.md) | Works when modelled — `powerAvailable` blocks effect and wear; optional seam defaults to available | `source-verified`, `runtime-probed` |
| [04 Service gate](04-service-gate.md) | Works — wear-out stops execution, `service_automation` restores once for a pro-rated fee | `source-verified`, `runtime-probed` |
| [05 Use](05-use.md) | Works — one `useAutomationAsset` writer, once per asset per Night; generator extra writer is a defect | `source-verified`, `runtime-probed` |
| [06 Night effect](06-night-effect.md) | Works — `applyAutomationEffect` has a live caller chain and mutates real state for every effect kind | `source-verified`, `runtime-probed` |
| [07 Negative probe](07-negative-probe.md) | Works — outage blocks effect + wear; service lapse stops effect; generator double-wear found | `source-verified`, `runtime-probed` |
| [08 Evidence and settlement](08-evidence-settlement.md) | Partial for a full year — 30-day walk shows one wear per working Night; year-boundary probe shows one wear + one maintenance charge per year | `source-verified`, `runtime-probed` |

## Report contents

- [verification.md](verification.md) — evidence classes, live-caller chains, probe commands and limitations
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- Stages: [01](01-orientation.md), [02](02-asset-profiles.md),
  [03](03-power-gate.md), [04](04-service-gate.md), [05](05-use.md),
  [06](06-night-effect.md), [07](07-negative-probe.md),
  [08](08-evidence-settlement.md)
- Fixed-seed probes under `probes/` (pre-fix `.out` and post-fix
  `.after.out` pairs):
  - `probe-02-buy-bind-night.seed1.ts` — purchase gates, rule binding, Night 1 effect and single wear
  - `probe-03-power-outage.seed1.ts` — outage blocks effect and wear, grid return resumes
  - `probe-04-wear-service.seed1.ts` — wear-out stops effect, `service_automation` restores, repeat refused
  - `probe-05-generator-double-wear.seed1.ts` — transfer-switch single wear during a carried outage
  - `probe-06-observation.seed1.ts` — `buildObservation()` power/automation view during an outage
  - `probe-07-multiday.seed1.ts` — 30-day seed-1 walk (pre-fix evidence)
  - `probe-08-year-boundary.seed1.ts` — day-365 → year-1 boundary: one effect, one wear and one maintenance charge per year
  - `probe-09-multiday-current.seed1.ts` + `.out` — 5-day post-fix walk: one profile wear point per working Night
  - `probe-07-year.seed1.ts` — superseded draft (3 phases per day); kept only for history, not cited

## Method

- Evidence classes: `source-verified` for every cited `src/...ts#symbol` and
  `lat.md` anchor; `runtime-probed` for the fixed-seed `--seed 1` dispatcher
  probes above; `test-verified` where the existing unit suite covers the seam.
- Every cited `src/...ts#symbol` was resolved in the current tree; every named
  helper was checked for a live caller outside its own module.

