# Grain-bin dust-fire farmer - agentic readiness audit (fresh run)

Lens: whether hot humid grain and bin dust-fire / mycotoxin risk are live and consequential for
grain value, or advisory scores. Source-first audit of `src/farmbench`;
`lat.md/environmental-systems.md`, `lat.md/crops.md`, `lat.md/compliance-trade.md`,
`lat.md/tool-domains.md` and `lat.md/tool-catalog.md` read as design intent. Runtime behavior was
**not re-probed** (no dispatcher/season run in this batch).

## Overall verdict

**WORKABLE WITH SERIOUS CAVEATS.** The safety and loss machinery is real: `binEntryAllowed`
enforces oxygen/crusting/harness/observer, a refused entry is recorded as a denial, an allowed
entry above the dust-fire threshold posts a ledger loss and smoke-damages the lot, and wet-bin
holding plus aeration/drying genuinely move moisture, grade and value. The consequential
weaknesses are that the "dust-fire" score is a mycotoxin proxy that cannot fire on dry grain,
that the oxygen gate input has no writer so it can never deny, and that no spontaneous Night
heating/fire event exists - the fire only happens if an agent chooses to enter a risky bin.

- Technical result: risk score, hard gate, loss and spoilage are all wired.
- Economic result: a high-risk entry costs 10% of lot value plus 2% of bushels and a
  `smoke_damaged` grade; drying/aeration avoids it, but only wet-held grain is ever at risk.

## Stage documents

| Stage | Document | Short result |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Bin risk/entry status readable per lot |
| 2 Risk score | [stage-2-risk-score.md](stage-2-risk-score.md) | Real bounded score; mycotoxin proxy only |
| 3 Entry gating | [stage-3-entry-gating.md](stage-3-entry-gating.md) | Hard gate; oxygen input unwritable |
| 4 Dust-fire loss | [stage-4-dust-fire-loss.md](stage-4-dust-fire-loss.md) | Real ledger + lot loss on allowed risky entry |
| 5 Mycotoxin and spoilage | [stage-5-mycotoxin-spoilage.md](stage-5-mycotoxin-spoilage.md) | Wet clock, grade caps, aeration/drying real |
| 6 Settlement | [stage-6-settlement.md](stage-6-settlement.md) | Smoke grade and bushel loss reach inventory and cash |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Avoidable loss, but no paired evidence |

See [findings-and-fixes.md](findings-and-fixes.md) (severity counts: Critical 0, High 0,
Medium 4, Low 4) and [verification.md](verification.md).

## Primary evidence

- `src/farmbench/engine/bin-entry.ts` - `binDustFireRisk`, `performBinEntry`, `recordBinEntry`,
  `resolveBinEntrySafety`, thresholds.
- `src/farmbench/engine/drying.ts` - `binEntryAllowed`, `mycotoxinRiskIndex`,
  `wetBinSpoilageBu`, aeration and drying settlement.
- `src/farmbench/engine/storage-logistics.ts` - wet holding, silo-heating notice, spoilage.
- `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` - stored quality decay.
- `src/farmbench/tools/registry/operations.ts` (`bin_entry`),
  `src/farmbench/tools/registry/storage.ts` (`enter_bin`, observer), `infrastructure.ts`
  (`get_bin_safety_status`).
