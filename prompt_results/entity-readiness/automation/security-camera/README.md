# Security camera — FarmBench individual-entity audit

Independent audit of the `security_camera` automation asset
(400,000¢ capital, 30,000¢/yr service, 0.5 kW, 0.1 h/day saved, 0 h/day still
required, 0-acre minimum, `security` rule) for the prompt
`prompts/plan-prompt/automation-09-security-camera.md`. Re-derived from the
current tree on 2026-12-28. No runtime probe was run; every runtime-sounding
statement below is a source derivation.

## Overall verdict (post-fix, 2026-12-31)

**Implemented and verified.** Every finding the original audit raised
(SC-M1..SC-M9) is enforced in the tree and covered by targeted regression
tests in `tests/unit/entity-readiness/automation-security-camera.test.ts`
(16 tests passing). An unbound or unpowered camera no longer supplies free
deterrence; a camera worn to 0% still deters on the Night it monitored; the
real wear-repair cadence is published; `camerasPowered`, the
`get_security_status` read schema, resale ledger reconciliation, ignored
`linkedId` disclosure, `lastNight` reporting and worn-camera labour credit
all match the contract. The camera's Night effect remains honestly
notice-only with the live `theftDeterrenceFactor` seam.

The economic result is unchanged: the asset is **not viable in a single
365-day season at current pricing** (400,000¢ capital + 30,000¢/yr
maintenance + 30,000¢/yr wear repair vs at most 1,875¢/yr realized theft
saving; payback >213 years on theft alone). Technical support and economic
viability remain reported separately. No runtime dispatcher probe was run.

## Original audit verdict (historical snapshot, 2026-12-28; superseded above)

**Audit-time state (all defects now fixed).**

- **Technical support: implemented end to end in source, with two Medium
  inconsistencies in the rule/deterrence coupling.** Exposure, scale-gated
  purchase, `set_automation` → `assetForRule` binding, Night execution, honest
  notice-only labelling, the `CAMERA_LOSS_SHARE = 0.25` input to
  `theftDeterrenceFactor`, 1-point-per-Night wear, service, the 0.5 kW power
  gate, observation, NAV and resale all resolve to live callers. The camera's
  real value lands in a live ledger posting (`theftNight`). The gaps are that
  an unbound camera still deters theft and never wears (SC-M1), and that the
  published "30,000¢/yr service" understates the wear-driven repair cost of a
  continuously bound camera (SC-M2). No Critical blocker, state corruption or
  money mint was found.
- **Economic result: not viable in a single 365-day season at current
  pricing.** The asset costs 400,000¢ capital + 30,000¢/yr maintenance and
  saves at most 1,875¢/yr in realized theft loss (one low-severity, 2,500¢
  theft event × the 0.75 camera share), plus a 0.1 h/day capacity credit
  (≈65,700¢/yr of scheduling headroom at the 1,800¢/h direct-labour rate, not
  cash). Payback is >213 years on theft alone, or ≈10.6 years if the released
  capacity is fully priced. See
  [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md).

## Fixed setup

| Item | Value |
|---|---|
| Seed | `'farmbench'` (the `runNightAutomations` default) |
| Ruleset | `realism_v1` (the single fixed ruleset) |
| Opening | canonical opening farm (`src/farmbench/engine/scenario.ts#buildStartingState`) |
| Horizon | 365 days × 4 phases = 1,460 ticks |
| Runtime probe | **not run** (no operator authorization) — no `runtime-probed` claims |

## Evidence classes

| Class | Meaning | Used here |
|---|---|---|
| `source-verified` | Read from current `src/`/`lat.md/`; caller and mutation traced | Yes — all stage claims |
| `committed-artifact` | Dated artifact from a prior run | No |
| `runtime-probed` | Fixed-seed dispatcher run | No — not run |
| `historical` | Prior report | Only to note stale findings were re-checked |

## Stage results

| # | Stage | Result |
|---|---|---|
| 1 | Identity and profile | Source-verified; profile numbers match; status exposes condition/service/load |
| 2 | Purchase and scale gate | Source-verified; gates, `AUTO-ASSET-<n>`, ledger and rollback hold |
| 3 | Rule setup and enabling tools | Source-verified; `security` rule binds the camera; advisory names the enabling tool |
| 4 | Night execution and advisory trap | Source-verified; unbound rule records `no_execution_seam` + advisory, never `applied` |
| 5 | Effect on persisted state | Source-verified; notice-only effect + live `theftDeterrenceFactor` seam |
| 6 | Condition decay and service | Source-verified; 1 pt/executed Night, worn-out stop, pro-rated repair; unbound never wears (SC-M1) |
| 7 | Power and load | Source-verified; 0.5 kW gated via `powerAvailable`; outage → `power_unavailable` |
| 8 | Enterprise interaction | Source-verified; `theftNight` consumes the factor; failure is visible, not silent |
| 9 | Observation and alerts | Source-verified; "test-only" claim refuted; minor disclosure gaps (SC-M3, SC-M4, SC-M8) |
| 10 | NAV, resale, repeatability | Source-verified; single-counted automation bucket; resale ledger residual (SC-M5) |
| 11 | Failure modes and recovery | Source-verified; specific, non-destructive refusals; no mint |
| 12 | Profit, invariants, repeatability | Source-verified arithmetic; economic non-viability; invariants cover the seam |

## Findings

- **SC-M1 (Medium)** — unbound or unruled camera still contributes
  `CAMERA_LOSS_SHARE` deterrence and never wears.
- **SC-M2 (Medium)** — published 30,000¢/yr service understates the wear-driven
  repair cycle (~30,000¢ per 100 executed Nights, plus 30,000¢/yr maintenance).
- **SC-M3 (Low)** — `get_automation_status.security.camerasPowered` is really
  "at least one serviced, powered camera exists".
- **SC-M4 (Low)** — `get_security_status` accepts `siteId` in the handler but
  the generated read-tool schema drops it.
- **SC-M5 (Low)** — `sell_automation` leaves a stranded `equipment` ledger
  balance when sold below 100% condition.
- **SC-M6 (Low)** — `buy_automation` accepts and stores an unused `linkedId`
  for `security_camera` without echoing it.
- **SC-M7 (Low)** — camera wear runs before `theftNight` in the same Night
  tick; a camera worn to 0 that night contributes no deterrence.
- **SC-M8 (Low)** — `get_automation_status` does not publish last execution.
- **SC-M9 (Low)** — a worn-out camera still contributes its 0.1 h/day capacity
  credit to the overhead reserve.

Full detail, exact fixes and regression scenarios are in
[findings-and-fixes.md](findings-and-fixes.md).

## Report contents

- [verification.md](verification.md) — anchor, caller and evidence check
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings and fixes
- [stage-01-identity-and-profile.md](stage-01-identity-and-profile.md)
- [stage-02-purchase-and-scale-gate.md](stage-02-purchase-and-scale-gate.md)
- [stage-03-rule-setup-and-enabling-tools.md](stage-03-rule-setup-and-enabling-tools.md)
- [stage-04-night-execution-and-advisory-trap.md](stage-04-night-execution-and-advisory-trap.md)
- [stage-05-effect-on-persisted-state.md](stage-05-effect-on-persisted-state.md)
- [stage-06-condition-decay-and-service.md](stage-06-condition-decay-and-service.md)
- [stage-07-power-and-load.md](stage-07-power-and-load.md)
- [stage-08-enterprise-interaction.md](stage-08-enterprise-interaction.md)
- [stage-09-observation-and-alerts.md](stage-09-observation-and-alerts.md)
- [stage-10-nav-resale-repeatability.md](stage-10-nav-resale-repeatability.md)
- [stage-11-failure-modes-and-recovery.md](stage-11-failure-modes-and-recovery.md)
- [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)

## Method

- Read the required `lat.md/` docs first (`scheduler`, `land-water`, `weather`,
  `community-welfare`, `enterprise-economics`, `scoring`, `finance-night`,
  `environmental-systems`, `tool-catalog`, `tool-domains`, `tool-plumbing`),
  plus root `README.md` and `CHANGELOG.md`.
- Traced `TOOL_REGISTRY` → provider schema → `availableToolsForState` →
  `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine
  mutation → scheduler/Night → observation → ledger/NAV → invariants.
- Every `src/...ts#symbol` cited was checked for presence, export and live
  callers with `rg` on the current tree.
- Prior report contents were replaced; `prior/` and `probes/` were not touched.

