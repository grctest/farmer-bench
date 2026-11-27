# Audit pack: Generator auto-transfer (`generator_auto_transfer`)

Source-only individual-entity readiness audit from prompt `automation-08-generator-auto-transfer.md`. All stages share one engine trace; entity specifics are below.

## Verdict

**Overall: Partially functional.** Technical support: **Partial** — kind/profile, purchase, ledger/NAV, condition/service, power gating and nightly effects are source-present and reachable, but the standing-rule layer is not authoritative, the published labour bands are inert, and the observation alert helpers are test-only. Economic result: **Not demonstrated** — no runtime 365-day probe was run, capital plus event-only maintenance are real costs, and the advertised labour saving is never settled. Committed reference-year artifacts are whole-farm dated evidence, not proof for this entity.

## Persona and evidence posture

**Audit posture.** Source-only, no runtime probe. Persona: AI agent running one 365-day `standard`-ruleset season, canonical opening scenario (`engine/state/opening-scenarios.ts`), fixed seed `3`, horizon 365 days, buying and operating this one asset. No `bun test`, no full `check` chain, no dispatcher probe, no live model provider. Runtime behavior is **not re-probed**; committed artifacts are dated evidence only.

**Evidence labels.** `source-verified` = read from current `src/farmbench`; `committed-artifact` = checked-in dated JSON/doc; `runtime-probed` = none in this audit; `historical` = prior reports/CHANGELOG (context only). Every claim below carries one label.

**Gate legend.** Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical. A stage is fully functional only when all applicable gates pass.

## Entity parameters (source-verified at `automation-assets.ts#AUTOMATION_ASSET_PROFILES`)

| Field | Value |
|---|---|
| id | `generator_auto_transfer` |
| label | Generator auto-transfer |
| capitalCents | 2,800,000 |
| annualMaintenanceCents | 160,000 |
| powerKw | 0 |
| hoursSavedPerDay / stillRequired | 0 / 0.1 |
| minScale (acres) | 0 acres |
| ruleKind | `security` |

## Gate-by-gate index

| Stage document | Verdict |
|---|---|
| [stage-01-identity-and-profile.md](stage-01-identity-and-profile.md) | Fully functional |
| [stage-02-purchase-and-scale-gate.md](stage-02-purchase-and-scale-gate.md) | Partially functional |
| [stage-03-rule-setup-and-enabling-tools.md](stage-03-rule-setup-and-enabling-tools.md) | Partially functional |
| [stage-04-night-execution-and-advisory-trap.md](stage-04-night-execution-and-advisory-trap.md) | Partially functional |
| [stage-05-effect-on-persisted-state.md](stage-05-effect-on-persisted-state.md) | Partially functional (notice-only, honest — F10) |
| [stage-06-condition-decay-and-service.md](stage-06-condition-decay-and-service.md) | Partially functional |
| [stage-07-power-and-load.md](stage-07-power-and-load.md) | Partially functional |
| [stage-08-interaction-with-enterprise.md](stage-08-interaction-with-enterprise.md) | Partially functional |
| [stage-09-observation-and-alerts.md](stage-09-observation-and-alerts.md) | Partially functional |
| [stage-10-nav-resale-and-repeatability.md](stage-10-nav-resale-and-repeatability.md) | Partially functional |
| [stage-11-failure-modes-and-recovery.md](stage-11-failure-modes-and-recovery.md) | Partially functional |
| [stage-12-profit-invariants-and-repeatability.md](stage-12-profit-invariants-and-repeatability.md) | Partially functional |

| [findings-and-fixes.md](findings-and-fixes.md) | 3 High, 5 Medium, 1 Low |
| [verification.md](verification.md) | symbol/name existence checks, constraints and evidence labels |

## Top findings for this entity

1. **F1 High** — Advertised labour saving is never simulated.
2. **F2 High** — `set_milking` rule kind is unreachable through `set_automation` (robotic milker).
3. **F3 High** — Advisory rule is dead as a scheduler, while a rule-independent loop executes assets.
4. **F4 Medium** — Published condition/reserve helpers are test-only; advisory notice has no enabling tool.
5. **F5 Medium** — `AUTOMATION_POWER_KW` duplicates profile power; service threshold duplicated.

No source, test, catalog, config, `lat.md/` or `plan-prompt/` file was modified by this audit.
