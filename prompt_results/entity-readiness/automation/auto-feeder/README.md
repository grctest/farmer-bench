# Prompt: auto feeder (FarmBench individual-entity audit)

Independent audit of the `auto_feeder` automation asset for the prompt
`prompts/plan-prompt/automation-01-auto-feeder.md`. Re-derived from the
current tree on 2026-12-28. The original audit was source-only; post-remediation
fixed-seed engine regression tests were run on 2026-12-30 (see
[verification.md](verification.md)).

## Overall verdict

**Implemented and verified (post-remediation, 2026-12-30).**

All seven audit findings (AF-M1, AF-M2, AF-L1..AF-L5) are now implemented in
source and covered by targeted regression tests; see the Implementation status
section in [findings-and-fixes.md](findings-and-fixes.md#implementation-status)
and the post-remediation commands in [verification.md](verification.md). The
original audit evidence below is retained for history.

- **Technical support: implemented end to end and verified.** Purchase and
  scale gate, rule bind, Night execution, the 2 kg/head feed draw, condition
  wear and service, power gating, observation, NAV and resale all resolve to
  live callers. The audit's two High defects (AF-M1 labour credit, AF-M2
  wear-cycle re-billing) and five Low findings (AF-L1..AF-L5) are enforced.
- **Economic result: still not viable in a single 365-day season at the
  40-head minimum under current pricing.** With AF-M2 fixed a continuously
  working feeder costs 180,000¢ annual maintenance + ~180,000¢ wear repairs +
  328,500¢ still-required hands = ~688,500¢/yr, against ~657,000¢ of
  model-priced labour saving at 1,800¢/h, and the 2,500,000¢ capital is not
  recovered in 365 days. This is a modeled pricing outcome, not an engine
  defect (see [12-profit-repeatability.md](12-profit-repeatability.md)).

## Evidence classes

| Class | Meaning | Used here |
|---|---|---|
| `source-verified` | Read from current `src/`/`lat.md/`; caller and mutation traced | Yes — all stage claims |
| `committed-artifact` | Dated artifact from a prior run | No |
| `runtime-probed` | Fixed-seed dispatcher run | Post-remediation only — see [verification.md](verification.md) |
| `historical` | Prior report | Only to record that stale findings were re-checked |

The runtime path was **not re-probed**. No fixed-seed dispatcher probe was
authorized for this pass; every runtime-sounding statement is a source
derivation.

## Stage results

| # | Stage | Result |
|---|---|---|
| 1 | Identity and profile | Source-verified; profile numbers match; one invariant gap (AF-L5) |
| 2 | Purchase and scale gate | Source-verified; gates, id, ledger and rollback hold; weak missing-`linkedId` refusal (AF-L4) |
| 3 | Rule setup and enabling tools | Source-verified; unbound rule is advisory, exact tool named in the notice |
| 4 | Night execution and advisory trap | Source-verified; advisory never counts as `applied` |
| 5 | Effect on persisted state | Source-verified; real inventory → herd reserve, value moved not copied |
| 6 | Condition decay and service | Source-verified; 1 pt/Night, worn-out stop, service at pro-rated cost; AF-M2 pricing defect |
| 7 | Power and load | Source-verified; 3 kW gated through `powerAvailable`; hint defect AF-L3 |
| 8 | Enterprise interaction | Source-verified; tick consumes `feedReserveKg`; failures stay visible |
| 9 | Observation and alerts | Source-verified; helpers have live callers; status tool omits last execution (AF-L2) |
| 10 | NAV, resale, repeatability | Source-verified; automation bucket is single-counted; ledger vs NAV drift (AF-L1) |
| 11 | Failure modes and recovery | Source-verified; non-destructive refuse paths, no mint |
| 12 | Profit, invariants, repeatability | Source-verified arithmetic; economic non-viability; state survives year boundary |

## Findings

All findings listed below were originally reported as open and are now
implemented and verified; see
[findings-and-fixes.md](findings-and-fixes.md#implementation-status) for the
per-finding status, changed symbols, and regression evidence.

- **AF-M1 (High)** — unbound or worn-out assets still receive the net
  `hoursSavedPerDay` capacity credit while the Night loop charges the
  still-required hands for them.
- **AF-M2 (High)** — wear-cycle service re-bills the full annual-maintenance
  fee roughly 3.65×/yr on top of the annual charge; the 180,000¢/yr service
  profile is materially understated.
- **AF-L1 (Low)** — repairs and the sale residual are posted to the capital
  `equipment` ledger account, leaving a stale equipment balance after sale.
- **AF-L2 (Low)** — `get_automation_status` omits `lastNight` execution and
  per-rule advisory state; `AUTOMATION_RULE_ADVISORY` has no structured
  enabling-tool mapping.
- **AF-L3 (Low)** — the `POWER_UNAVAILABLE` notice names `refuel_generator`
  even when no generator exists, and `get_power_status`'s top-level
  `enablingTool` is `settle_power_export`.
- **AF-L4 (Low)** — `buy_automation` for `auto_feeder` without `linkedId`
  returns a generic `VALIDATION_ERROR`.
- **AF-L5 (Low)** — `assertLeverageState` does not check automation asset id
  uniqueness or that `linkedId` resolves to a live herd.

Stale findings re-checked and not reproducible in current source: the
no-resale finding (A-F3) is resolved by live `sell_automation`, and the
"condition never decays" finding is resolved by `useAutomationAsset` in
`runNightAutomations`. AF-03/AF-04 (`applied` derived from `didWork`, unlinked
feeder `AUTOMATION_NO_HERD`) do not reappear.

## Files

- [verification.md](verification.md) — anchor, file and document checks
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, fixes and regressions
- [01-identity-profile.md](01-identity-profile.md)
- [02-purchase-scale-gate.md](02-purchase-scale-gate.md)
- [03-rule-setup-enabling.md](03-rule-setup-enabling.md)
- [04-night-execution.md](04-night-execution.md)
- [05-persisted-effect.md](05-persisted-effect.md)
- [06-condition-service.md](06-condition-service.md)
- [07-power-load.md](07-power-load.md)
- [08-enterprise-interaction.md](08-enterprise-interaction.md)
- [09-observation-alerts.md](09-observation-alerts.md)
- [10-nav-resale.md](10-nav-resale.md)
- [11-failure-recovery.md](11-failure-recovery.md)
- [12-profit-repeatability.md](12-profit-repeatability.md)

## Persona / run parameters for the intended agent

- Fixed seed: `farmbench` (the default in `runNightAutomations`); a real run
  threads the published `runConfig.weatherSeed`.
- Ruleset: default standard ruleset.
- Opening scenario: default starting state (`buildStartingState`) with a single
  herd of at least 40 head, cash ≥ 2,500,000¢.
- Horizon: 365 days = 1,460 ticks, four phases/day (`morning`, `afternoon`,
  `evening`, `night`).

These parameters are recorded for reproducibility; no run was executed.
