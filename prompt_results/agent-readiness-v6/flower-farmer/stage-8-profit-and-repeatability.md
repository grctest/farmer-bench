# Stage 8 — Profit and repeatability — cut-flower farmer (v6 re-run)

**Verdict:** Not verifiable. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Settled | `postLedgerEntry`, `accountBalanceCents`, `scoreFarmRun` | `engine/ledger.ts`, `engine/scoring.ts` | bunch revenue, labour/cooler/spoilage, dual-basis NAV | source-verified |
| Durable | `assertStateInvariants`, `assertHistoryAndGradedLots` | `engine/state/invariants.ts`, `invariants-extra.ts:1910` | lots/cuts survive year boundary | source-verified |
| Effective | `growingCropValueCents` | `engine/crop-valuation.ts`, `engine/scoring.ts:21` | repeat-cut stands multiply by remaining cuts | source-verified |
| Gap | flower NAV bucket | `engine/scoring.ts:1490` uses generic `lotNavLines`; no flower line in `nav.ts`/`scoring-nav-helpers.ts` | FF-05 | source-verified |

## Trace

Seed/plug cost, per-cut hand labour, cooler cost, one-time spoilage and bunch revenue reconcile through the ledger and dual-basis NAV; `growingCropValueCents` multiplies repeat-cut stands by remaining cuts, and invariants protect lot/cut state across ticks and year boundaries. A second planting-to-sale cycle is structurally reachable. The only structural gap is FF-05 (Low): flower lots are valued in the generic `inventory` bucket with no separately reportable flower NAV line. No fixed-seed flower cycle was executed, so economic viability is **not verifiable**; `README.md:3` figures are whole-farm evidence, not a persona margin.

Finding link: [FF-05](../findings-and-fixes.md#ff-05--low--no-separate-flower-nav-bucket).

## Renewal (current source)

Renewed 2026-11-30: FF-05 open — flower lots valued in generic `inventory`, no separate NAV line. Current symbols: `FLOWER_CROP_IDS`, `applyFlowerHarvestCompletion`, `flowerCoolingGate`, `buyerStandingBlock`, `flower_cull`, `harvestGradeForCrop`. Historical stage analysis above is retained.
