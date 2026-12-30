# Robotic milker — FarmBench individual-entity audit

Audit date: 2026-12-28. Scope: one `robotic_milker` automation asset
(18,000,000¢ capital, 900,000¢/yr maintenance, 6 kW, 4 h/day saved, 1.5 h/day
still required, 40-head minimum, `set_milking` rule).

## Verdict

**Partially functional** — source-verified only; no fixed-seed dispatcher probe
was run.

- **Technical support: partially functional.** Exposure, scale-gated purchase,
  `set_milking` rule binding, Night execution, condition wear/service, the 6 kW
  power gate, observation, NAV and resale all exist and resolve. The core effect
  is only a stamp, and for any herd that has ever been collected the same-Night
  livestock tick recomputes and overwrites that stamp (F-01). The `collect` gate
  also accepts a robotic milker without checking power (F-02). `get_automation_status`
  does not report last execution (F-03).
- **Economic result: not established and not viable from the milker's own
  output.** The asset mints no milk lot and no cash. Its cost stack is
  18,000,000¢ capital + 900,000¢/yr maintenance + 985,500¢/yr of still-required
  labour (1.5 h/day × 1,800¢/h) + a 6 kW load. Its only production channel is
  unlocking `collect` without a milking parlor and avoiding missed-session yield
  loss (up to 15% per missed session), which F-01 defeats for collected herds.

## Fixed setup for this audit

| Item | Value |
|---|---|
| Seed | `'farmbench'` (the `runNightAutomations` default) |
| Ruleset | `realism_v1` (the single fixed ruleset) |
| Opening | canonical opening farm (`src/farmbench/engine/scenario.ts#buildStartingState`) |
| Horizon | 365 days / 4 phases per day |
| Runtime probe | **not run** (no operator authorization) — no `runtime-probed` claims |

## Evidence classes

- `source-verified` — established by reading the current tree.
- `committed-artifact` — not used for current status in this pass.
- `runtime-probed` — **none** in this pass.
- `historical` — only used to note prior finding IDs and the prompt's stale caveats.

## Report contents

- [verification.md](verification.md) — anchor, caller and evidence check
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings and fixes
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

## Resolved prior caveats

- **RM-01 resolved** (source-verified): `set_milking` is now a member of
  `AUTOMATION_RULE_KINDS`, `set_automation` accepts and validates it, and
  `runNightAutomations` executes the bound robotic milker.
- **RM-03/RM-M1 no longer matches current source** (source-verified):
  `autoMilking` now filters through `milkableDairyHerd`, which rejects
  non-dairy, zero-head and dry-off herds, and returns an unchanged state with no
  notes when nothing is milkable.
- **RM-02 remains open** (source-verified): the effect is still a milking-clock
  stamp, not a milk-production change.

## Method

- Read `lat.md/*.md` (excluding `tests/` and `.cache/`), `README.md`,
  `CHANGELOG.md` and the current `src/` tree.
- Re-derive every claim from current source; prior reports were used only for
  finding IDs and probe ideas.
- No `bun test`, full check chain or live provider run was executed.
- No files outside `prompt_results/entity-readiness/automation/robotic-milker/`
  were modified.

