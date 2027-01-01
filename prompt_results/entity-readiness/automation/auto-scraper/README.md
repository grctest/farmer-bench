# Prompt: auto scraper (FarmBench individual-entity audit)

Independent audit of the `auto_scraper` automation asset for the prompt
`prompts/plan-prompt/automation-03-auto-scraper.md`. Re-derived from the current
tree on 2026-12-28. No runtime probe was run; every runtime-sounding claim is
source-derived.

## Overall verdict

**Fully functional (technical support); economically not viable in a single
365-day season at the 60-head minimum under current pricing.**

- **Technical support: implemented end to end and all findings remediated.**
  Purchase and scale gate, rule bind, Night execution, the 0.6× housing-manure
  residue with a matching storage credit, condition wear, service, power
  gating, observation, NAV and resale all resolve to live callers. The original
  findings (AS-M1..AS-M3, AS-L1..AS-L5) are now implemented and verified by
  targeted regression tests; no High/Medium/Low finding remains open and no
  Critical blocker or direct money mint was found in the `auto_scraper` path.
  See `Implementation status` in
  [findings-and-fixes.md](findings-and-fixes.md).
- **Economic result: not viable in a single 365-day season at the 60-head
  minimum under current pricing.** The wear cycle is now normalized to one
  annual maintenance basis per 365 working Nights (AS-M2), so the earlier
  ~3.65× re-billing overstatement is gone; capital and upkeep still dominate
  the 0.75 h/day net capacity credit (see
  [12-profit-repeatability.md](12-profit-repeatability.md)). This is an
  economics finding, not an implementation gap.

> Post-implementation note (2026-12-30): the source tree already carried the
> AS-M1, AS-M2, AS-L1, AS-L2, AS-L3 and partial AS-L4 remediations. This pass
> fixed the remaining AS-M3 shared-default-rule overwrite and AS-L4 head-based
> `linkedId` invariant coverage, corrected the AS-L5 `lat.md/providers.md`
> mapping, added `tests/unit/engine/auto-scraper-readiness.test.ts`, and
> re-verified all findings with targeted tests. The original 2026-12-28 audit
> text below is preserved as the audit record.

## Evidence classes

| Class | Meaning | Used here |
|---|---|---|
| `source-verified` | Read from current `src/`/`lat.md/`; caller and mutation traced | Yes — all stage claims |
| `committed-artifact` | Dated artifact from a prior run | No |
| `runtime-probed` | Fixed-seed dispatcher run | No — not run |
| `historical` | Prior report | Only to record that stale findings were re-checked |

The runtime path was **not re-probed**. No fixed-seed dispatcher probe was
authorized for this pass; every runtime-sounding statement is a source
derivation. Committed tests were read as evidence of intended seams, not as
proof that today's source still behaves identically.

## Stage results

| # | Stage | Result |
|---|---|---|
| 1 | Identity and profile | Source-verified; profile numbers match; one invariant gap (AS-L4) |
| 2 | Purchase and scale gate | Source-verified; gates, id, ledger and rollback hold |
| 3 | Rule setup and enabling tools | Source-verified; unbound rule is advisory, exact tool named in the notice; shared-kind default-id collision (AS-M3) |
| 4 | Night execution and advisory trap | Source-verified; advisory never counts as `applied` |
| 5 | Effect on persisted state | Source-verified; real herd pool → storage mass move; no mass destroyed |
| 6 | Condition decay and service | Source-verified; 1 pt/Night, worn-out stop, service at pro-rated cost; AS-M2 pricing defect |
| 7 | Power and load | Source-verified; 2 kW gated through `powerAvailable`; hint defect AS-L3 |
| 8 | Enterprise interaction | Source-verified; storage nightly fill and `manureReconciliation` read the persisted delta; failures stay visible |
| 9 | Observation and alerts | Source-verified; helpers have live callers; status tool omits last execution (AS-L2) |
| 10 | NAV, resale, repeatability | Source-verified; automation bucket is single-counted; ledger vs NAV drift (AS-L1) |
| 11 | Failure modes and recovery | Source-verified; non-destructive refuse paths, no mint |
| 12 | Profit, invariants, repeatability | Source-verified arithmetic; economic non-viability; state survives year boundary |

## Findings

> All eight findings below were implemented and verified on 2026-12-30. See
> `Implementation status` in [findings-and-fixes.md](findings-and-fixes.md)
> for the fix, evidence and behavior change per id.

- **AS-M1 (High)** — unbound or worn-out assets still receive the net
  `hoursSavedPerDay` capacity credit while the Night loop charges the
  still-required hands for them.
- **AS-M2 (High)** — wear-cycle service re-bills the full annual-maintenance
  fee roughly 3.65×/yr on top of the annual charge; the 240,000¢/yr service
  profile is materially understated.
- **AS-M3 (Medium)** — `set_automation` derives the default rule id from the
  rule kind; `overnight_work_continuation` is shared by `auto_scraper`,
  `grain_dryer_controller` and `egg_collector`, so a scraper rule without an
  explicit `ruleId` silently overwrites an existing dryer/collector rule.
- **AS-L1 (Low)** — repairs and the sale residual are posted to the capital
  `equipment` ledger account, leaving a stale equipment balance after sale.
- **AS-L2 (Low)** — `get_automation_status` omits `lastNight` execution and
  per-rule advisory state; `AUTOMATION_RULE_ADVISORY` has no structured
  enabling-tool mapping.
- **AS-L3 (Low)** — the `POWER_UNAVAILABLE` notice names `refuel_generator`
  even when no generator exists, and `get_power_status`'s top-level
  `enablingTool` is `settle_power_export`.
- **AS-L4 (Low)** — `assertLeverageState` does not check automation asset id
  uniqueness or that a supplied `linkedId` resolves to a live herd.
- **AS-L5 (Low)** — `lat.md/providers.md` still documents
  `AUTOMATION_ASSET_WORN_OUT` as mapping to `buy_automation`; current code maps
  it to `service_automation`.

Stale findings re-checked and not reproducible in current source: the
no-resale finding (A-F3) is resolved by live `sell_automation`, the "worn-out
alert tells the agent to buy" finding (A-F2) is resolved in
`automationAssetConditionAlerts` and `NOTICE_TOOL_BY_CODE`, and the
empty/partial provider-schema finding (A-F1) is resolved by the generated
closed schema plus `AUTOMATION_HANDLER_ARG_KEYS`. `autoScraping` conserves the
manure mass it moves: the herd pool drops, storage and the storage mass ledger
rise by the same kilograms.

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
- Ruleset: `realism_v1` (the only ruleset; `resolveRunConfig` forces it).
- Opening scenario: default starting state (`buildStartingState`) with a herd
  of at least 60 head, cash ≥ 4,000,000¢, and a registered manure-storage
  facility (without storage headroom the scraper is a documented no-op).
- Horizon: 365 days = 1,460 ticks, four phases/day (`morning`, `afternoon`,
  `evening`, `night`).

These parameters are recorded for reproducibility; no run was executed.
