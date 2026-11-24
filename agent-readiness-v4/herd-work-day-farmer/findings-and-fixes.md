# Findings and fixes — herd-work-day farmer (v4)

Severity-ranked, v3 IDs retained. Every v3 finding was re-opened against current source; v1/v2/v3 fixes were consulted and re-verified. Status is v4 status. Runtime limit: source- and regression-test-verified; no new fixed-seed probe was run.

Severity: **High** = core premise non-functional; **Medium** = cosmetic/gameable/weak payoff; **Low** = observability/reachability friction. Status: **FIXED** = verified closed by applied post-v3 work; **PARTIAL** = publication/sub-item closed but headline goal unmet; **still-open** = re-confirmed present; **NEW**/**REGRESSED** = none here.

---

## HW-1 — High — FIXED — FEC direction and rotation are real

**Current evidence.** `runDrenchDecision` reads `lastDrenchProduct` from the seam and passes it into `drenchEfficacy`, so `rotated` is meaningful (`src/farmbench/engine/herd-work.ts:252-261`); the `targeted && rotated` 0.95 branch is reachable and the result carries `efficacy` (`:312-323`). `tests/unit/engine/v3-livestock-fixes.test.ts:186-262` verifies fresh-FEC wormer → `rotated: true, efficacy > 0.9`, repeat → `rotated: false`, rotated moxidectin → lower resistance. **Fix:** none.

## HW-2 — High — FIXED — Resistance accumulator is risk-driven and consumable

**Current evidence.** Selection pressure is derived from `outcome.resistanceRisk` and can be negative for a high-efficacy rotated drench (`engine/herd-work.ts:269-277`); the new value is stored in `drenchResistance` (`:297-300`) and read on the next drench (`:252`), including by `get_herd_status` (`tools/registry/foundation.ts:223-225,314-318`). **Fix:** none.

## HW-3 — Medium — still-open (partial) — Drench gated; weigh/trim and capacity are not

**Current evidence.** `runDrenchDecision` now refuses a session before its scheduled day with `NOT_YET_DUE` (`engine/herd-work.ts:247-251`), but `runWeighSession` (`:163-204`) and `runHoofTrimSession` (`:206-228`) have no scheduled-day check, and `scheduleHerdWorkDay` bounds only day 1..365, cash and the 24-session cap (`:99-120`). No `HERD_WORK_KINDS[kind].hours` budget against phase capacity. **Exact fix:** gate all three completion paths on the scheduled ordinal and budget hours against `engine/scheduler/capacity.ts#phaseCapacity`.

## HW-4 — Medium — FIXED — Drench result is informative

**Current evidence.** Result data now includes `product`, `rotated`, `efficacy`, `resistanceRisk`, `resistance`, `note`, `withdrawalTicks` and `residueTestedProducts` (`engine/herd-work.ts:312-323`). **Fix:** none.

## HW-5 — Medium — FIXED — FEC is herd-derived by default

**Current evidence.** The tool derives `fecEpg`/`daysSinceFec` from `herd.parasiteProgramme` when present (`tools/registry/herd-work.ts:40-48,148`) and only uses caller overrides as labels; `tests/unit/engine/v3-crossfile-notes.test.ts:135-156` asserts efficacy 0.95 from recorded FEC. **Fix:** none.

## HW-6 — Medium — FIXED — Treatment ids unique

**Current evidence.** `recordTreatment` is passed `sessionId` (`engine/herd-work.ts:283-290`); `tests/unit/engine/v3-livestock-fixes.test.ts:264-275` asserts distinct ids for same-tick drenches. **Fix:** none.

## HW-7 — Medium — still-open (partial) — Orientation improved but incomplete

**Current evidence.** `get_herd_status` now exposes `conditionScore` (health-derived fallback), `bcsTrend`, `housing`, `drench` resistance/last product and actionable alerts (`tools/registry/foundation.ts:223-318`), but still omits `avgWeightKg` and fridge temperature/excursions. **Exact fix:** add baseline-estimated weight (with an `estimated` flag) and a fridge summary to both `get_herd_status` and `Observation.herds`.

## HW-8 — Low — still-open — No species/product validation on drench

**Current evidence.** `runDrenchDecision` validates only session kind and completeness (`engine/herd-work.ts:243-246`); any product string is accepted for any species. **Exact fix:** validate against `TreatmentProductRule` (`engine/livestock-husbandry.ts:574-584`) before recording.

## HW-9 — Medium — PARTIAL — Published flags verified; seed 1 unprofitable

**Current evidence.** `docs/reference/scripted-year-baseline.json:16-44` records seed 1 at −478,835¢ (`profitable:false`, UNPROFITABLE) and seeds 2–3 at +945,707¢ / +1,469,650¢ (`profitable:true`) — 2/3 profitable. `scripts/check-reference-year.ts:13,40-55` keeps `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only as the threshold for the published flag and fails closed both ways when a published flag disagrees with recomputed profit; `lat.md/validity-evidence.md` now records seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks. **Caveat:** seed 1 remains unprofitable, no muster-specific payoff band exists, and symmetric weigh noise remains. **Fix:** none local; calibrate fixed costs/yields from external data before asserting a higher floor.

## HW-10 — FIXED (carried) — Weigh cannot invent performance

`runWeighSession` defaults an unweighed herd to `DEFAULT_CULL_WEIGHT_KG` with 0.97–1.03 noise (`engine/herd-work.ts:190-197`). **Fix:** none.

## HW-11 — FIXED (carried) — Cold chain is real and gating

Fridge warms only without power (`engine/herd-work.ts:327-359`), lowers `vaccineEfficacy` (`:363-366`) and flips `husbandry_task vaccinate` to ineffective (`tools/registry/animal-care.ts:685-799`). **Fix:** none.

## HW-12 — Low — still-open — Fridge seam only exists after booking

**Current evidence.** `advanceHerdWorkNight` returns state unchanged when `extendedSystems.herdWork` is undefined (`engine/herd-work.ts:357`); the seam is first created by booking. A never-mustered farm reports a perfect fridge forever. **Exact fix:** create the seam lazily in `advanceHerdWorkNight` or on livestock registration.

## HW-13 — Low — FIXED — No 0.5 efficacy floor

**Current evidence.** `vaccineEfficacy` is `Math.max(0, 1 - fridgeExcursions * 0.1)` (`engine/herd-work.ts:363-366`); a warm fridge can fully invalidate a vaccine. **Fix:** none.

## HW-14 — Low — still-open — Weigh does not seed BCS history

**Current evidence.** `runWeighSession` only updates `avgWeightKg` (`engine/herd-work.ts:188-200`); `conditionScoreHistory` is seeded by the separate `track_condition` tool (`tools/registry/animal-care.ts:586-588`). **Exact fix:** call `nextBcsHistory` from the weigh session.

## HW-15 — Low — FIXED — `trim` alias accepted

**Current evidence.** The tool normalizes `rawKind === 'trim'` to `hoof_trim` and handles both cases (`tools/registry/herd-work.ts:101,132-133`). **Fix:** none.

---

## v3 findings now closed by applied fixes

- **HW-1**, **HW-2** (High) — drench rotation/FEC direction and resistance economics.
- **HW-4**, **HW-5**, **HW-6** (Medium) — informative results, herd-derived FEC, unique treatment ids.
- **HW-13**, **HW-15** (Low) — efficacy floor removed; `trim` alias.
- Partial: **HW-9** (Medium) — publication half only: published flags verified bidirectionally, but seed 1 remains unprofitable and no muster band exists.
- Carried FIXED: **HW-10**, **HW-11**.

## Re-scan after the later landed change set

Re-checked all still-open findings against the subsequent commit. **No additional finding was demonstrably closed:** `runWeighSession` (`engine/herd-work.ts:163-204`) and `runHoofTrimSession` (`:206-228`) still have no scheduled-day gate and no hours budget (HW-3 open); `get_herd_status` still omits weight/fridge (`tools/registry/foundation.ts:223-318`, HW-7 open); `runDrenchDecision` still accepts any product for any species (`engine/herd-work.ts:243-246`, HW-8 open); `advanceHerdWorkNight` still no-ops on an absent seam (`engine/herd-work.ts:357`, HW-12 open); and weigh still does not seed BCS history (`:188-200`, HW-14 open). The new automation/power and labor changes touch separate seams. New caveat: HW-9 is PARTIAL, not FIXED — publication is truthful but seed 1 is unprofitable.

## Recommended fix order

1. HW-3 — gate weigh/trim completion and budget hours.
2. HW-7/HW-12 — expose weight/fridge and always-on cold chain.
3. HW-8/HW-14 — product validation and BCS seeding. Preserve all FIXED paths with their regressions.
