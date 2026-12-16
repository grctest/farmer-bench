# Mixed flower + oilseed sunflower farmer — agent readiness audit (v6)

**Persona:** two enterprises on one farm: cut-flower bunches and oilseed sunflower, separate IDs/units/channels, shared field history and labour.
**Verdict: Partially functional.** Technical support: identities, units and channels are separated and both enterprises run; there is no per-enterprise profit allocation readout and no flower NAV line. Economic result: not established (source-only, no authorized probe).

## Audit basis

- Standard ruleset, default opening, 365-day horizon; suggested `--seed 1` not probed (no dispatcher probe authorized).
- Docs: all non-test `lat.md` (structural pass), `lat.md/flowers.md` in full, targeted crops, catalog-domains, enterprise-economics, land-water, crop-operations, machinery-labor, scheduler, marketing-channels, events-markets, invariants, scoring, tool-catalog/tool-plumbing/tool-domains, finance; root `README.md`, `CHANGELOG.md`.
- Trace: field/variety/market reads → planting → shared scheduler → harvest → bunch vs lb/bu lots → florist vs oilseed channels → ledger/NAV.

## Stages

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Separate IDs | fully functional | [stage-2-separate-ids.md](stage-2-separate-ids.md) |
| 3 | Shared field and rotation | partially functional | [stage-3-shared-field-and-rotation.md](stage-3-shared-field-and-rotation.md) |
| 4 | Shared labor and scheduling | fully functional | [stage-4-shared-labor-and-scheduling.md](stage-4-shared-labor-and-scheduling.md) |
| 5 | Bunch versus pound inventory | fully functional | [stage-5-bunch-versus-pound-inventory.md](stage-5-bunch-versus-pound-inventory.md) |
| 6 | Channel separation | fully functional | [stage-6-channel-separation.md](stage-6-channel-separation.md) |
| 7 | Profit allocation | partially functional | [stage-7-profit-allocation.md](stage-7-profit-allocation.md) |
| 8 | Repeatability | partially functional | [stage-8-repeatability.md](stage-8-repeatability.md) |

## Findings

| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| MX-1 | Medium | No separate flower NAV line: flower value rides shared inventory and growing-crop buckets (prior MX-07) | `src/farmbench/engine/state/nav.ts#detailedNavSync` |
| MX-2 | Medium | No per-enterprise profit-allocation readout: the flower enterprise budget covers flower crops only and there is no oilseed contribution report | `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget` |
| MX-3 | Low | Zoned flower lots use the shared `L-` prefix (crop id embedded) while whole-field flower lots use `FL-`; the "disjoint namespace" claim holds only for whole-field cuts | `src/farmbench/engine/crop-zones.ts` (lot id at 1365), `src/farmbench/engine/crop-completion.ts` (1569) |
| MX-4 | Low | The prompt's AUD-02 note is stale: ornamental flower ids have a calibrated heat rule | `src/farmbench/engine/crop-zones.ts#floweringHeatGroup`, `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES` |

MX-04 (flower variety rows), MX-05 (FL- prefix), MX-06 (`flower_cull` vs `oil_crush`) and AUD-03 (`buyerStandingBlock`) are resolved. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
