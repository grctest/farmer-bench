# The night-asset-effects farmer

Audit of FarmBench under one narrow systems lens: **powered, serviced capital
automation assets apply their Night effect and wear once per Night** through the
public tool surface and the 365-day season.

Prompt: `prompts/extra-prompts/operations/15-night-asset-effects-farmer.md`.
Audit date: 2026-12-29. Re-derived from the current tree with fixed-seed
`--seed 1` dispatcher probes.

## Overall verdict

**Mostly works — the once-per-night, service- and power-gated Night effect is
live, observable and settles real state; one real double-wear defect exists on
the automatic-transfer generator, and two observability gaps remain.**

- **Works:** `AUTOMATION_ASSET_PROFILES` defines nine kinds with capital,
  maintenance, rated kW, residual labour, scale gates and the rule each kind
  enables; `buy_automation` / `set_automation` / `service_automation` /
  `get_automation_status` / `get_power_status` / `report_grid_outage` are
  reachable; `applyAutomationEffect` is called once per asset per completed
  Night from `runNightAutomations` inside the scheduler tick; a serviced asset
  wears exactly one point per Night it works; cutting power via
  `report_grid_outage` stops the effect **and** the wear; a worn-out (0%)
  asset stops executing and `service_automation` restores it for one pro-rated
  charge.
- **Defect (Medium):** a `generator_auto_transfer` bound to an enabled
  `security` rule wears **two points per carried outage Night** — one from
  `executeAutomationAsset` because `AUTOMATION_GENERATOR_READY` counts as
  `didWork` while the grid is down, and one from `wearGeneratorSwitch` in
  `advancePowerNight`. Seed-1 probe: condition 100 → 98 → 96 over two outage
  Nights.
- **Defect (Medium):** `set_automation` defaults the rule id to
  `AUTO-<ruleType>`, so binding two assets that share a rule kind
  (`overnight_work_continuation` covers `auto_scraper`,
  `grain_dryer_controller` and `egg_collector`) silently overwrites the first
  rule.
- **Gap (Low):** power is an optional seam. A fresh seed-1 farm has
  `extendedSystems.power === undefined`, `powerAvailable` returns `true`, and
  `get_power_status` reports `power: null, available: true`; the agent cannot
  tell that power is unmodelled rather than a live grid.
- **Gap (Low):** `get_automation_status` omits the Night-pass log and any
  explicit wear-charge marker; the log is only in
  `get_power_status.lastNightExecutions` and
  `observation.infrastructure.automation.lastNight`, and single-charge is only
  inferable by diffing `conditionPct`.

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
- Fixed-seed probes under `probes/`:
  - `probe-02-buy-bind-night.seed1.ts` + `.out` — purchase gates, rule binding, Night 1 effect and single wear
  - `probe-03-power-outage.seed1.ts` + `.out` — outage blocks effect and wear, grid return resumes
  - `probe-04-wear-service.seed1.ts` + `.out` — wear-out stops effect, `service_automation` restores, repeat refused
  - `probe-05-generator-double-wear.seed1.ts` + `.out` — transfer-switch double wear during a carried outage
  - `probe-06-observation.seed1.ts` + `.out` — `buildObservation()` power/automation view during an outage
  - `probe-07-multiday.seed1.ts` + `.out` — 30-day seed-1 walk: 30 applied Nights = 30 wear charges, 0 double charges
  - `probe-08-year-boundary.seed1.ts` + `.out` — day-365 → year-1 boundary: one effect, one wear and one maintenance charge per year
  - `probe-07-year.seed1.ts` — superseded draft (3 phases per day); kept only for history, not cited

## Method

- Evidence classes: `source-verified` for every cited `src/...ts#symbol` and
  `lat.md` anchor; `runtime-probed` for the fixed-seed `--seed 1` dispatcher
  probes above; `test-verified` where the existing unit suite covers the seam.
- Every cited `src/...ts#symbol` was resolved in the current tree; every named
  helper was checked for a live caller outside its own module.

