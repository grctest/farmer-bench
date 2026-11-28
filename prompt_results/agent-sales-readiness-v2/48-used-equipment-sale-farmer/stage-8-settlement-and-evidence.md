# Stage 8 — Settlement and evidence

Runtime probes show real cash and gain/loss posting; the committed lens delta is a proxy.

**Runtime `[RP]` (seed 1).**
- `sell_machine planter_8row priceCents:1` → `OK`, cash +712,500c, gross 750,000c, commission 22,500c, transport 15,000c, loss 825,962c.
- `repair_machine utility_tractor_75 conditionGain:25` → `OK`, state resale −1,332,692c, reported valueGain +129,808c.

**Committed artifact `[CA]`.** `docs/reference/scripted-year-baseline.json` → `lensCounterfactuals` has `48-used-equipment-sale-farmer`, seed `3`, `nav`, `deltaCents: 349952`, `pass:true`. Transform: `machineLens(... 'machine resale value', SOUND, WORN, ['documented','undocumented'])` at `runner/lifecycle-drivers-environmental.ts:1346-1352` — a proxy over machine resale, not a sale-tool replay.

**Bottom line.** Equipment resale value flow is real and settled. The material defect is the repair/condition-write valuation basis, which also undermines the "repairs compound NAV" narrative in prompt 50.
