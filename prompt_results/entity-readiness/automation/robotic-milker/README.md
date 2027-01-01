# Robotic milker — FarmBench individual-entity audit

Audit date: 2026-12-28. Scope: one `robotic_milker` automation asset
(18,000,000¢ capital, 900,000¢/yr maintenance, 6 kW, 4 h/day saved, 1.5 h/day
still required, 40-head minimum, `set_milking` rule).

## Verdict

**Implemented and verified (post-fix, 2026-12-31)** — all six open findings
(F-01..F-07 minus the already-correct F-06) are fixed in the current tree and
covered by targeted tests.

- **Technical support: verified fixed.** The Night milking stamp now writes the
  session fields the livestock tick reads (`lastMilkingOrdinal`/`milkingsToday`)
  so it survives the same-Night roll (F-01). `collect` now requires the robot to
  be powered and names `service_automation` for a worn-out unit (F-02).
  `get_automation_status` reports `lastNight` and per-asset `lastRun` (F-03).
  Scale refusals for head-based assets name `buy_livestock` and document the
  40-head minimum (F-04). A failed `loadWithinBackup` names the power recovery
  tool (F-05). `lat.md/providers.md` correctly maps `AUTOMATION_ASSET_WORN_OUT`
  to `service_automation` (F-06). Unpowered/worn-out assets no longer accrue the
  still-required labour charge (F-07).
- **Economic result: unchanged from the audit.** The asset still mints no milk
  lot and no cash; its cost stack is 18,000,000¢ capital + 900,000¢/yr
  maintenance + 985,500¢/yr of still-required labour (when powered and bound)
  + a 6 kW load. Its benefit remains unlocking `collect` without a parlor and
  avoiding missed-session yield loss (up to 15% per missed session), which now
  actually holds after the first collection (F-01 fixed). No fixed-seed runtime
  profitability probe was authorized in this pass; technical support and
  economic viability remain reported separately.

<details>
<summary>Original audit verdict (2026-12-28, superseded — findings now fixed)</summary>

The 2026-12-28 pass was source-verified only with no fixed-seed dispatcher
probe. It recorded: exposure, scale-gated purchase, `set_milking` rule binding,
Night execution, condition wear/service, the 6 kW power gate, observation, NAV
and resale all exist and resolve; the core effect was stamp-only and overwritten
by the same-Night livestock tick for collected herds (F-01); the `collect` gate
accepted a robotic milker without checking power (F-02); and
`get_automation_status` did not report last execution (F-03). It also recorded
that the asset mints no milk lot and no cash and carries an 18,000,000¢ capital +
900,000¢/yr maintenance + 985,500¢/yr still-required labour + 6 kW cost stack.
All open findings from that pass are now fixed and verified (see above and
findings-and-fixes.md).

</details>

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

