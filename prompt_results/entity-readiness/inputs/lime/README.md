# lime - FarmBench individual-entity readiness audit

Input: `lime` (Lime, catalog price). Prompt: `prompts/plan-prompt/input-03-lime.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: lime is one of five catalog soil amendments; `applyLime`
  raises pH and `phQualityFactor`, surface passes wait for incorporation, and the
  spreader kit, hopper capacity and pH ceiling bound a booking. An unregistered
  agronomic-window rejection and unit/reservation gaps remain.
- Economic viability: **not established**.

## Stage index (section 3)

All stages with matrices are in [stages.md](stages.md).

| # | Stage | Result |
|---|---|---|
| 1 | Identity and catalog | fully functional |
| 2 | Purchase and inventory | fully functional |
| 3 | Application mechanics | fully functional |
| 4 | Best and worst use | fully functional |
| 5 | Enterprise interaction | fully functional |
| 6 | Observation and alerts | fully functional |
| 7 | Failure modes and recovery | partially functional |
| 8 | Profit and repeatability | not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/catalog/data/products/soil_amendment.json#lime` (one of five).
- `src/farmbench/engine/soil.ts#applyLime`;
  `src/farmbench/tools/registry-work-order-lime.ts#LIME_HOPPER_CAPACITY_KG`,
  `#LIME_PH_CEILING`.
- `src/farmbench/engine/soil-grading.ts#limeStaleStatus`.
