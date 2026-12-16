# 60 - The flower-cull-compost farmer

Audit of the cull-versus-compost lens: unmarketable flowers are a grade-routing and disposal boundary, never a cash mint.

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**. No dispatcher probe was executed; claims are source-verified with `--seed 1` as the probe convention and "no runtime ledger delta measured" wherever a probe would normally be quoted.

## Verdict

Partially works. The cull grade is a persisted, real grade with a canonical 0.65 haircut; the food-bank donation outlet refuses unsound grades, including `cull`; and the shared consumption block prevents laundering. But the dedicated `flower_cull` channel is effectively unreachable for its only accepted grade, because `UNSOUND_LOT_GRADES` contains `cull` and the raw-lot consumption block refuses it before the cull channel settles. Flower cull also has no compost feedstock path (compost accepts stored manure only) and no waste-duty kind, so unmanaged cull material has no economic trace.

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works |
| 2 Grade routing | [stage-2-grade-routing.md](stage-2-grade-routing.md) | works |
| 3 No cash for cull | [stage-3-no-cash-for-cull.md](stage-3-no-cash-for-cull.md) | mint-guard works; cull outlet blocked |
| 4 Compost boundary | [stage-4-compost-boundary.md](stage-4-compost-boundary.md) | dead/missing feedstock |
| 5 Waste duty gate | [stage-5-waste-duty-gate.md](stage-5-waste-duty-gate.md) | dead/missing duty kind |
| 6 Donation boundary | [stage-6-donation-boundary.md](stage-6-donation-boundary.md) | works |
| 7 Catalog and tool wiring | [stage-7-catalog-and-tool-wiring.md](stage-7-catalog-and-tool-wiring.md) | works (cull branch dead) |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | works |

Findings: [findings-and-fixes.md](findings-and-fixes.md)
