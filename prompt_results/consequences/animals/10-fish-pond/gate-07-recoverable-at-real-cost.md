# Gate 7 - Recoverable at real cost

Care, ration correction, water wait, rebuild and replacement must be
reachable, bounded and charged once; recovery must not erase history.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `manage_fish_pond` actions `care` (default), `aerate`, `treat`, `repair`; `build_fish_pond` for new ponds (`crop-animal-expansion.ts:737-808, 471-511`). |
| Registration and availability predicate | Unconditional in `M/A/E`; care/aerate/treat additionally need an available hired worker. |
| Handler | `careForFishPond`, `aerateFishPond`, `treatFishPond`, `repairFishPond`. |
| Engine mutation | Health/ration/last-care; oxygen/last-aerate; disease/health/last-treat; structure condition/resale + pond conditionPct. |
| Scheduler/Night caller | Night re-derives oxygen/disease/health from the pond unless the same-day paid stamp is present (936-972). |
| Persisted state | The stamps and the restored condition are persisted; survival and fingerlings are never restored by any action. |
| Observation/alert | `POND_CARE` notice; `POND_OXYGEN_ALERT`/`POND_DISEASE_ALERT` clear only when the recomputed value clears; grade alert reflects health. |
| Recovery action | The four paid actions plus waiting for water; no pond removal or replacement. |
| Buyer/disposal gate | None specific to recovery. |
| Ledger/NAV settlement | care `feed`, aerate `fuel`, treat `veterinary`, repair `repairs`; each credits cash. Repair raises NAV by the restored condition basis. |
| Exact source symbols | `careForFishPond` (1452-1531), `aerateFishPond` (555-614), `treatFishPond` (617-677), `repairFishPond` (685-764), `POND_CARE_COST_CENTS` (116), `POND_AERATE_COST_CENTS` (122), `POND_TREAT_COST_CENTS` (124), `POND_REPAIR_CENTS_PER_POINT` (126). |
| Evidence class | source-verified. |

## Recovery options

| Harm | Reachable recovery | Cost | Bounded gain | Residual damage |
|---|---|---|---|---|
| Low health | care | 500c/visit | +10 now, +3 Night buffer for 3 days | survival never recovers; worst-night stamp persists |
| Wrong ration | care with corrected `ration` | 500c | growth returns to 1/night (`under` -> `plan`); `over` penalty removed | ration stamp persists until next care |
| Water shortage | wait for drought to pass, or acquire/repair a well or right | water-tool costs | delivered litres rise through `pondWaterSupplyL` | `waterShortagePct` is overwritten next Night; no pond-specific water purchase |
| Low oxygen | aerate | 800c/visit | +30 clamped to 100, once/day | next Night recomputes from weather/density |
| Disease | treat | 1200c/visit | -50 clamped, +5 health, once/day | next Night recomputes from health/survival/oxygen/shared ponds |
| Structure | repair | 400c/point | restores condition and resale exactly, bounded by missing points | history remains on the structure |
| Dead/zero survivors | none | - | - | harvest returns `NO_SURVIVORS`; restock returns `ALREADY_STOCKED` |
| Pond retirement | none | - | - | field stays reserved for the run |

## Idempotency

- Care/aerate/treat refuse a second same-day visit
  (`animal-enterprises.ts:1466-1471, 565-570, 627-632`), so retries cannot
  double-charge or double-heal.
- Repair is bounded by `100 - condition`: a second call after a full repair
  returns `NOTHING_TO_REPAIR` (703-713).
- No action restores `survivalPct` or `fingerlings`, so recovery cannot erase
  the mortality history.

## Gaps

- Repair restores 4,000c of structure NAV per 400c spent on a 1-acre pond
  (capital 400,000c / 100 points), a 10x basis; and 120 stocked nights wear at
  least 240 points, so the structure is fully worn each cycle (FB-FISH-06).
- There is no pond removal, replacement or rebuild: `buildFishPond` refuses a
  field already ponded (`FIELD_ALREADY_PONDED`, 1131-1133), and no tool retires
  a pond (FB-FISH-09).
- Care/aerate/treat require a hired worker and ignore owner labour
  (`workerAvailable`, `labor.ts:499-510`); with the opening state's absent
  `labour` seam they refuse `WORKER_UNAVAILABLE` until a hand is hired.

## Gate verdict

**Partially functional.** Every paid recovery is bounded and once per phase,
and history is preserved; rebuild/replacement is absent and the structure
economics are skewed.
