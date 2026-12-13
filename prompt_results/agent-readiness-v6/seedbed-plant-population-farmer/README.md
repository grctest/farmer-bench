# Seedbed and plant-population farmer - readiness audit

Persona: a stand-establishment specialist whose edge is emergence - seed populations, seedbed preparation and downforce so every acre emerges even.
Prompt: `prompts/scenario-prompts/57-seedbed-plant-population-farmer.md`.

## Fixed setup record

- Seed: `1`. Ruleset: `realism_v1` (the only ruleset).
- Opening: canonical `standard` opening; crop/field domains active.
- Horizon: 365 days / 1,460 ticks.
- No runtime probe was authorized or run. Runtime behavior is **not re-probed**.

## Overall verdict: Partially functional

- Technical support: **partially functional (source-verified)**. The establishment loop is real: planting validates seed-rate units and inventory, binds or queues machine/operator work, charges seed only for a bound order, settles depth/downforce/population through `plantingSeedbedFactor`, creates a stand with persisted population factors, and prices growth/NAV from that stand. The defects are in identity and decision support: the zoned planting path trusts a caller `seedSkuId` at a signed-programme gate and persists it (High), no crop except canola gets a default target population so the thin-stand/replant alert is dead by default, and planter plate/meter checks are substring-based and dropped on the zoned path.
- Economic result: **not established**. No fixed-seed 365-day run was executed.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional (source-verified) |
| 2 Populations | [stage-2-populations.md](stage-2-populations.md) | Partially functional - no default target |
| 3 Seedbed and downforce | [stage-3-seedbed-downforce.md](stage-3-seedbed-downforce.md) | Partially functional - zoned setup ignored |
| 4 Planting settlement | [stage-4-planting-settlement.md](stage-4-planting-settlement.md) | Functional with a zoned identity gap |
| 5 Early threats | [stage-5-early-threats.md](stage-5-early-threats.md) | Functional (source-verified) |
| 6 Stand value | [stage-6-stand-value.md](stage-6-stand-value.md) | Functional (source-verified) |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not established |

Findings: [findings-and-fixes.md](findings-and-fixes.md) - **Critical 0, High 1, Medium 2, Low 1**.
Method: [verification.md](verification.md).
