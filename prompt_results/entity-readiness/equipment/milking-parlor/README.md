# The milking parlor (FarmBench individual-entity audit)

Audit of the single `milking_parlor` machine ("Milking parlor (6-stall)") for
`prompts/plan-prompt/equipment-12-milking-parlor.md`. Re-derived from current
source on 2026-12-29. Prior report contents were replaced; `prior/` and
`probes/` were not touched (neither exists in this folder).

## Verdict

**Functional (all 13 findings implemented and verified)** — 2026-12-30 pass.
The original 2026-12-29 audit findings MP-F01..MP-F15 are all closed: see the
"Implementation status" section of
[findings-and-fixes.md](findings-and-fixes.md) and the command/result log in
[verification.md](verification.md).

- Technical support: the parlor has a live catalog identity, acquisition/lease
  path, parity of the collect gate, wear/service/breakdown/repair/lay-up, milk
  minting that reaches cow state and the tank, resale/auction and NAV; plus the
  previously missing seams now enforced — frozen-water-line (`WATER_FROZEN`)
  and failed-cold-start (`COLD_START_REFUSED`) gates cleared by
  `manage_dairy action=winterise_parlor`, a hard milking-cadence cap
  (`MILKING_CADENCE_REACHED`), `milking` refused as a non-executable work
  order, reachable mud wear (×2.5) from the run-weather approach, per-cow
  `dailyMilkKg` allocation and components, a fresh-parlor calibration stamp,
  a liner-hours consumer, a shared calibration consequence used by collect and
  Night, a shared parlor ready gate and neglect/cold/traffic-aware breakdown
  odds.
- Evidence: 49 targeted tests (26 existing MP-01..MP-12 + 23 new MP-F01..MP-F15
  regressions) pass in `bun test tests/unit/entity-readiness/equipment-milking-parlor*.test.ts`.
- Economic result: still not re-probed end-to-end. No seed, ruleset or market
  claim is made.

Fixed target recorded for any later probe (not executed here): seed
`milking-parlor-audit`, ruleset `realism_v1` (the only ruleset in
`resolveRunConfig`), detail `individual`, standard opening scenario
(`buildStartingState`), horizon 365 days.

## Evidence summary

| Check | Result |
|---|---|
| Source symbol anchors | 39 checked, 0 missing (all named symbols resolve) |
| Cited source files | 17 checked, 0 missing |
| lat.md references | 15 checked, 0 unresolved |
| Catalog rows for `milking_parlor` | exactly 1 |
| Runtime probes | 0 executed |
| Findings raised | 13 (0 Critical, 3 High, 5 Medium, 5 Low) |

## Stage verdicts

| Stage | Verdict |
|---|---|
| 1 Identity, catalog, acquisition | Fully functional (source-verified) |
| 2 Work enabled and compatibility | Fully functional (MP-F03, MP-F07) |
| 3 Best and worst conditions | Fully functional (MP-F01, MP-F05, MP-F12) |
| 4 Settings, hygiene, calibration | Fully functional (MP-F06, MP-F09, MP-F10) |
| 5 Operation, capacity, buffers, scheduling | Fully functional (MP-F04, MP-F07, MP-F08) |
| 6 Wear, service, breakdown | Fully functional (MP-F05, MP-F09, MP-F12) |
| 7 Repair and parts | Fully functional (source-verified) |
| 8 Winter lay-up and cold start | Fully functional (MP-F01, MP-F02) |
| 9 Interaction with the dairy enterprise | Fully functional (MP-F07, MP-F15, winter gates) |
| 10 Resale, auction and NAV | Fully functional (source-verified) |
| 11 Failure modes and recovery | Fully functional (MP-F02, MP-F03) |
| 12 Profit, invariants, repeatability | Invariants verified by targeted tests; long-horizon economic repeatability not probed |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-identity-catalog-acquisition.md](01-identity-catalog-acquisition.md)
- [02-work-enabled-compatibility.md](02-work-enabled-compatibility.md)
- [03-field-conditions.md](03-field-conditions.md)
- [04-settings-calibration.md](04-settings-calibration.md)
- [05-operation-capacity-refuel.md](05-operation-capacity-refuel.md)
- [06-wear-service-breakdown.md](06-wear-service-breakdown.md)
- [07-repair-parts.md](07-repair-parts.md)
- [08-winter-layup-cold-start.md](08-winter-layup-cold-start.md)
- [09-enterprise-interaction.md](09-enterprise-interaction.md)
- [10-resale-auction-nav.md](10-resale-auction-nav.md)
- [11-failure-modes-recovery.md](11-failure-modes-recovery.md)
- [12-profit-invariants-repeatability.md](12-profit-invariants-repeatability.md)

## Method

- Read the required `lat.md/` design docs plus `README.md` and `CHANGELOG.md`
  first, then re-derived every claim from `src/farmbench/...`.
- Evidence classes used: `source-verified` only. No `committed-artifact`,
  `runtime-probed` or `historical` claim is made in this pass.
- Stage gates applied per section 3 of the prompt: Exposed, Reachable,
  Executed, Effective, Observable and recoverable, Settled and durable,
  Repeatable and economical.
- A helper, constant or notice with no live caller is called out as such.

