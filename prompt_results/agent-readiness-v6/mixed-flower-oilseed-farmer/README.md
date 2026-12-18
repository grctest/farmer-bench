# Audit — The mixed flower + oilseed sunflower farmer (bunches and pounds)

> **Audit config (recorded, not executed):** seed `1`; ruleset `realism_v1`; opening scenario `standard` (the default opening farm, two zoned fields); horizon **365 days / 1,460 ticks** (4 phases/day).
>
> **Runtime behavior was NOT re-probed.** The operator forbade a fixed-seed public-dispatcher probe and all test commands. Every material claim below is **source-verified** against current `src/farmbench`, **committed-artifact** (dated design docs / catalog JSON — dated evidence, not proof of today's behavior), or **historical** (prior reports used only as leads). No claim is **runtime-probed**. Source arithmetic is used only where it proves an impossibility or a dead path, never to assert a dispatcher success.

## Overall verdict

**Partially functional.**

- **Technical support — mostly functional, with two material gaps.** The two enterprises are genuinely distinct in identity, units, lot-id namespace, channels, gates, ledger and observation. The separation mechanisms are present and fail-closed. But (1) the advertised florist sale / demand-settlement actions are **not expressible through the provider-facing schema** (MX-FF-06), and (2) the ornamental flower block's **calibrated flowering-heat grade branch has no live caller** (MX-AUD-02). These prevent a "fully functional" classification.
- **Economic viability — not verifiable.** No runtime season was executed and no persona-specific profitability artifact exists. Source arithmetic additionally shows the advertised 18% florist premium is **not cash-realizable on raw bunch lots** (MX-FF-07). Generic reference profitability and one-seed results are explicitly not accepted as proof for this persona.

## Findings summary

| Id | Severity | Title | Status |
| --- | --- | --- | --- |
| MX-AUD-02 | High | Flower flowering-heat grade branch is dead at the live harvest call site | Open (residue of prompt-listed AUD-02 at current owner) |
| MX-FF-06 | High | Provider schemas drop `crop`/`quantity`/`lotId` from `sell_direct` and `settle_florist_demand` | Open |
| MX-FF-07 | High | Florist 18% premium not cash-realizable on raw flower bunch lots | Open (newly derived; sibling-audit FF-07 still present in source) |
| MX-07 | Medium | No separate flower NAV line | Open (prompt-listed still-open item, confirmed at current owner) |

No Critical, and no additional Low findings in this pass. No unit-conversion leak between the two enterprises was found (stage 5).

## Resolved since prior audit (source-verified; NOT re-reported as open)

Checked against current `src/farmbench`; line numbers in the prompt/prior reports were leads only.

| Prior id | Resolution confirmed at current symbol | Evidence |
| --- | --- | --- |
| MX-04 | Named flower variety rows exist in `catalog/data/varieties/varieties.json` (`cut_flowers_mixed_early/full`, `sunflower_flowers_ornamental_early/tall`) and reach the agent through `rankVarietiesCanonical` in `get_variety_ranking`. | `tools/registry/observe.ts#get_variety_ranking:1632`; `engine/varieties.ts#rankVarietiesCanonical:279` |
| MX-05 | Bunch lots mint `FL-${order.id}`, disjoint from oilseed `L-` harvest ids. | `engine/crop-completion.ts:1592`; `engine/harvest.ts#harvestToInventory:808` |
| MX-06 | `flower_cull` (cull-only, -60%, bunch) and `oil_crush` (`sunflower`, `lb`) are disjoint catalog channels; `sell_direct` rejects a flower lot in a non-flower channel and a wrong-unit lot. | `catalog/data/markets/markets.json`; `tools/registry/market-channels.ts:541-555, 628-666` |
| AUD-03 | `buyerStandingBlock` gates `sell_direct` before any price or capacity applies; buyer standing is one authority. | `engine/buyer-standing.ts#buyerStandingBlock:222`; `tools/registry/market-channels.ts:490-501` |

**Important nuance on AUD-02.** The prompt lists AUD-02 as still open with the premise "oilseed `sunflower` has a calibrated heat rule but the ornamental flower block does not." That premise is **false in current source**: `FLOWERING_HEAT_RULES` has `cut_flowers` and `sunflower_flowers` keys (`engine/timing-curves.ts:657,666`) and `floweringHeatGroup` routes both ids (`engine/crop-zones.ts:1776-1777`). The *still-open residue* is different: the live harvest call site never passes the persisted hot-day count into the grade helper, so the branch is dead. It is filed as **MX-AUD-02** at its current owner rather than as the original finding (see `findings-and-fixes.md#MX-AUD-02`).

## Stage documents

| Stage | File | Verdict |
| --- | --- | --- |
| 1. Orientation | [01-orientation.md](01-orientation.md) | Fully functional |
| 2. Separate IDs | [02-separate-ids.md](02-separate-ids.md) | Fully functional |
| 3. Shared field and rotation | [03-shared-field-rotation.md](03-shared-field-rotation.md) | Fully functional |
| 4. Shared labor and scheduling | [04-shared-labor-scheduling.md](04-shared-labor-scheduling.md) | Fully functional |
| 5. Bunch versus pound inventory | [05-bunch-vs-pound-inventory.md](05-bunch-vs-pound-inventory.md) | Partially functional (MX-AUD-02) |
| 6. Channel separation | [06-channel-separation.md](06-channel-separation.md) | Partially functional (MX-FF-06) |
| 7. Profit allocation | [07-profit-allocation.md](07-profit-allocation.md) | Partially functional (MX-FF-07, MX-07) |
| 8. Repeatability | [08-repeatability.md](08-repeatability.md) | Fully functional (no runtime re-probe) |

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, positive/negative regression scenarios, and the `Resolved since prior audit` table.
- [verification.md](verification.md) — evidence legend, symbol → file map, claim classification, and what was explicitly not verified.

## Scope guardrails observed

No audit of farmer home life, succession, beekeeping, livestock or land expansion. Oilseed `sunflower` is treated only as a canonical pound-denominated comparator, never rebranded as a cut flower. The lens is strictly whether two enterprises with different units and channels coexist without cross-contamination.
