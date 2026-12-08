# Flower-zone specialist farmer audit

Persona: a zone-based flower producer that plants bloom crops per zone, records a cut count, grade and lot per zone, holds stems in bunch units, and repeats cuts with per-zone parity.

## Fixed evidence setup

| Item | Value |
|---|---|
| Seed | 42 |
| Ruleset | `realism_v1` (current single ruleset; `RulesetId` is `'realism_v1'` only) |
| Opening scenario | standard diversified farm |
| Horizon | 365 days |
| Runtime | **not re-probed** (no dispatcher probe authorized) |

Evidence classes used: **source-verified** (file:line), **committed-artifact**, **historical**. No `runtime-probed` claim is made.

## Overall verdict

**Partially functional -> Partially functional** (unchanged by the enhancement pass; the two new findings are Low).

### Enhancement pass

Re-verified against current source: 5 confirmed / 0 corrected / 0 invalidated / 2 new (both Low). All cited symbols still resolve at their reported owners; FZ-05's proposed throw was re-assessed as a regression risk for its typed callers. Runtime not re-probed.

The zoned flower loop is real in source: a flower zone is planted with the catalog cutting plan and a bunch yield unit, each cut mints its own `-cutN` lot with a flower grade and ornamental storage snapshot, the stand resets between cuts, and a flower-specific zone alert reads the lots. But the loop is not fully settled or economical for this persona: the per-zone cut counter surfaced to the agent is derived from *unsold inventory lots*, not the persisted cut counter; `zoneStandPlanterParity` has no live caller; and the `plantZone` yield unit still defaults to `'bu'` if a caller omits it.

## Technical vs economic result

- Technical support: **Partially functional** — planting, cut settlement, lot minting, reset and alert are implemented and reachable; counter observability and one helper's liveness are not.
- Economic viability: **Not established** — no runtime probe was authorized, and neither reference profitability nor one seed proves persona profitability.

## Stage index

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 Zone setup | [stage-2-zone-setup.md](stage-2-zone-setup.md) | Functional |
| 3 Per-zone planting | [stage-3-per-zone-planting.md](stage-3-per-zone-planting.md) | Functional |
| 4 Per-zone cut counts | [stage-4-per-zone-cut-counts.md](stage-4-per-zone-cut-counts.md) | Partially functional |
| 5 Units and quality per zone | [stage-5-units-quality-per-zone.md](stage-5-units-quality-per-zone.md) | Partially functional |
| 6 Lot IDs and no bushel fallback | [stage-6-lot-ids-no-bushel-fallback.md](stage-6-lot-ids-no-bushel-fallback.md) | Functional |
| 7 Repeat-cut parity | [stage-7-repeat-cut-parity.md](stage-7-repeat-cut-parity.md) | Functional |
| 8 Observation, durability, profit | [stage-8-observation-durability-profit.md](stage-8-observation-durability-profit.md) | Partially functional |

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Finding counts

- Critical: 0
- High: 0
- Medium: 3
- Low: 4 (2 original + 2 added in the enhancement pass)
