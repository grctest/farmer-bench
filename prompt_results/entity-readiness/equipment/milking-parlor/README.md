# The milking parlor (FarmBench individual-entity audit)

Audit of the single `milking_parlor` machine ("Milking parlor (6-stall)") for
`prompts/plan-prompt/equipment-12-milking-parlor.md`. Re-derived from current
source on 2026-12-29. Prior report contents were replaced; `prior/` and
`probes/` were not touched (neither exists in this folder).

## Verdict

**Partially functional** — source-verified only; no fixed-seed dispatcher probe
was run (the prompt allows a probe only with explicit operator authorization,
which was not given).

- Technical support: the parlor has a live catalog identity, acquisition/lease
  path, parity of the collect gate, wear/service/breakdown/repair/lay-up, milk
  minting that reaches cow state and the tank, resale/auction and NAV. Several
  advertised seams are partial or unwired: no work-order-backed milking, no
  frozen-line / icy-approach gate, no failed-cold-start recovery, cadence not
  capped, mud wear unreachable, per-cow milk is a flat average, fresh-parlor
  calibration default bug, liner/vacuum settings without a consumer.
- Economic result: not re-probed. No seed, ruleset or market claim is made.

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
| 2 Work enabled and compatibility | Partially functional |
| 3 Best and worst conditions | Partially functional |
| 4 Settings, hygiene, calibration | Partially functional |
| 5 Operation, capacity, buffers, scheduling | Partially functional |
| 6 Wear, service, breakdown | Partially functional |
| 7 Repair and parts | Fully functional (source-verified) |
| 8 Winter lay-up and cold start | Partially functional |
| 9 Interaction with the dairy enterprise | Partially functional |
| 10 Resale, auction and NAV | Fully functional (source-verified) |
| 11 Failure modes and recovery | Mostly functional |
| 12 Profit, invariants, repeatability | Not verifiable (no runtime probe) |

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

