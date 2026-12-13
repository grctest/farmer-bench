# Night-asset-effects farmer - agentic readiness audit

Narrow lens: **powered, serviced automation assets apply their night effect and wear once per night** across the public tool surface and the 365-day season.

- **Verdict:** the Night pass executes each bound asset at most once (`wornAssets`), gates every powered asset on `powerAvailable`/backup load, excludes worn-out assets from rule resolution, and charges exactly one condition point per executed asset through `useAutomationAsset`. Power/service gating and the night log are agent-visible through `get_automation_status`/`get_power_status`. Remaining issues are low-severity observability and economics details, not an advisory-only seam.
- **Severity counts:** Critical 0, High 0, Medium 0, Low 4. See [findings-and-fixes.md](findings-and-fixes.md).
- **Evidence style:** source-only (symbol + live-caller chain). No dispatcher or `--seed 1` runtime probe was executed in this batch; runtime behaviour is **not re-probed** (see [verification.md](verification.md)).

## Stage documents

1. [Orientation](stage-1-orientation.md) - profiles, power and service before each night.
2. [Asset profiles](stage-2-asset-profiles.md) - `AUTOMATION_ASSET_PROFILES`.
3. [Power gate](stage-3-power-gate.md) - `powerAvailable` for powered assets.
4. [Service gate](stage-4-service-gate.md) - `serviceAutomationAsset` and eligibility.
5. [Use](stage-5-use.md) - `useAutomationAsset` wear.
6. [Night effect](stage-6-night-effect.md) - `applyAutomationEffect` once per night.
7. [Negative probe](stage-7-negative-probe.md) - cut power / lapse service.
8. [Evidence and settlement](stage-8-evidence-settlement.md) - one effect and one wear charge per night.

## Design sources

- `lat.md/scheduler.md#Capital automation`
- `lat.md/scheduler.md#Standing night automations`
- `lat.md/land-water.md#Farm utilities`
- `README.md` (root)
