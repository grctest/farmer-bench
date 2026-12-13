# Stage 1 - Identity and state

Verdict: **Fully functional** (source-verified). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Ladder identity | Three tools, catalog-first | `WeedTool = 'weeder' \| 'hoe' \| 'herbicide'`; `WEED_TOOL_ECONOMICS`; `WEED_LADDER_CATALOG_ROW` | `src/farmbench/engine/application-constraints.ts` (1613-1630, 1670-1680) |
| Resistance state | Derived 0..1 from persisted orders | `fieldMoaResistance` rebuilds per-mode factors from completed work orders | `src/farmbench/engine/agronomy.ts#fieldMoaResistance` (620-730) |
| Persisted stamp | Mechanical resistance record | `WeedResistanceStamp` on the field via module augmentation | `src/farmbench/engine/crop-operations.ts` (149-164) |
| Exposed | `scout_field` | `resistance`, `resistanceLimit`, `resistanceVisiblePressure` in the scouting result | `src/farmbench/tools/registry/field-work.ts` (980-984) |
| Bounds | Capped factor | `resistanceFactorAfterSpray` clamps 0..1; `SPRAY_RESISTANCE_GATE = 0.9` | `application-constraints.ts` (1826); `field-work-resistance.ts` (24) |
| State-derived | No caller label | Resistance is computed from work orders; caller-supplied resistance labels are echoed, never applied | `crop-operations.ts` (172-177, 192-235) |

## Trace

Resistance is not a free-standing number: it is rebuilt from the persisted spray/weed work-order history (`fieldMoaResistance`) plus one persisted mechanical stamp, and the scouting surface publishes the peak. No agent tool accepts a resistance value.

## Findings

None.
