# Verification — flower field zones

Scope: source-only; `bun test`, check chain and live model providers not run. No dispatcher probe authorized.

| Check | Method | Result |
| --- | --- | --- |
| `cut_flowers`/`sunflower_flowers` in `CROP_IDS`/catalog | `schemas.ts:43-71`; catalog JSON files | Pass — source-verified |
| Zone bounds 1–6 and soil/acres/yield potential | `field-zones.ts#assertFieldZones`/`#FIELD_ZONES_MIN/MAX` | Pass — source-verified |
| Per-zone cut counter persisted and incremented | `crop-zones.ts:489-512,1069-1072` | Pass — source-verified |
| Cut lot id encodes field+zone+crop but not cut | `crop-zones.ts:1001` | **F-07** — source-verified |
| Non-final cuts skip `appendZoneHistory` | `crop-zones.ts:1031-1044` | **F-07** — source-verified |
| Four-cut parity across zones | `zone-fanout.ts#planHarvestFanout:190-244` no parity rule | **F-07** — source-verified |
| Flower-cut work-order operation / crew | `scheduler/work-orders.ts:16-45`; `scheduler/index.ts:234-254` | **F-08** — source-verified |
| Bunch unit; no bushel/test-weight fallback | `crop-zones.ts:1001-1006`; `crop-zone-commit.ts:398-405` | Pass — source-verified |
| Grade from state-derived overlay | `crop-zone-commit.ts:352-386` | Pass — source-verified |
| Flower GDD target / base | `crop-zones.ts:132-165` no flower entries; fallback 1200/10 | **F-11** — source-verified |
| Per-zone observation / NAV | `observe-views.ts:2655`; `scoring.ts:1103` | Pass — source-verified |
| Fixed-seed 365-day terminal state / zone economics | not re-probed | **Not verifiable** this session |

Evidence: **source-verified** for all source claims; **committed-artifact** for catalog JSON; **historical** for prior dated packs; **runtime-probed = none**.
