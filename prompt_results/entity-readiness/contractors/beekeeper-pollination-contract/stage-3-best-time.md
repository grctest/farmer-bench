# Stage 3 — Best time to engage (bloom windows)

**Stage verdict: Partially functional.** Offers are crop-linked and timed to the GDD flowering window for pollination-sensitive stands, and flowering forecasts are observable — but the offer targets the current year only when a bloom is already projected, and its `startDay` is recomputed live at accept time.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Bloom windows from crop GDD / pollinationSensitivity | source-verified | `registry-apiary-contracts.ts:55-114` (uses `gddForDay`, `stand.gddTarget`, `pollinationSensitivity(stand.cropId) > 0`) | PASS |
| Nectar-season fallback days 60–240 | source-verified | `apiary.json:14-15`; `registry-apiary-contracts.ts:115-116,168-180` | PASS |
| Offers publish start/end overlapping real bloom | source-verified | `registry-apiary-contracts.ts:78-110` (`startDay` ≈ 50% GDD, `endDay` ≈ 70% GDD) | PASS (for a growing sensitive stand) |
| Flowering stage = GDD fraction [0.5, 0.7) | source-verified | `engine/phenology.ts:280-292` (`stageForGdd`) | PASS |
| Agent can see bloom forecast before committing | source-verified | `predictedFloweringDay` in field observation `observe-views.ts:1537-1539`, `observability.ts:303`, alert `observe-alerts.ts:891-893`; offers expose window via `manage_bees action=offers` | PASS |
| Accept before bloom is the safe path | source-verified | Invariant requires `acceptedDay < startDay` when same year (`invariants-livestock.ts:441-442`) — see stage 4 | PASS |
| Pre-bloom calendar offer targets a reachable settlement year in a 365-day run | source-verified | `registry-apiary-contracts.ts:123-125` sets `yearIndex = currentYear + 1` when no bloom projected; settlement requires that year (`bees.ts:1316`) | **FAIL (BP-07)** |

## Full trace

- **Public tool/action + exact schema.** `manage_bees action=offers` with optional `fieldId`, `cropId`; returns `{ offers: PollinationOffer[] }` (`registry-apiary-contracts.ts:199-227`). `PollinationOffer` fields `offerId/yearIndex/startDay/endDay/feeCentsPerHive/maxHives/fieldId?/cropId?/settlementRisk` (`:21-31`).
- **Registration/availability predicate.** Same as stage 1; no apiary prerequisite.
- **Handler.** `pollinationOffers` private generator (`:43-181`) computes per-field windows from weather/GDD (`:62-110`), then chooses `yearIndex` (`:115-129`), capacity (`:138-144`) and fee (`:145-152`).
- **Engine mutation.** Offers are read-only (`code:'OK'`, `state` unchanged, `:226`).
- **Scheduler/Night caller.** None for offers; settlement later at Night (stage 10).
- **Persisted state + invariants.** Offers are ephemeral; not persisted. The accepted contract stores the derived window (`registry-apiary-contracts.ts:284-296`) and must satisfy `assertApiaryContracts` (`invariants-livestock.ts:415-494`).
- **Observation/alert.** Bloom forecast via `predictedFloweringDay`; offers must be pulled explicitly — no proactive pollination opportunity (`profit-opportunities.ts` grep empty).
- **Ledger/NAV settlement.** None at offer time.
- **Evidence class:** source-verified; seed not exercised; runtime not re-probed.

## Findings

- **BP-07 (Medium)** — a calendar-fallback offer accepted before bloom (`today < 60`, no sensitive stand) sets `yearIndex = currentYear + 1`, whose settlement window falls outside a single 365-day run. `registry-apiary-contracts.ts:123-125`; `bees.ts:1316`.
- **BP-09 (Low)** — `startDay/endDay` (and thus `offerId`) are recomputed from live weather/GDD at accept time, so an offer seen in one phase may not match in a later phase (stage 5).
