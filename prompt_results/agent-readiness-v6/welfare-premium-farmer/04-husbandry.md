# Stage 4 — Husbandry

Goal: breeding, assistance, calving, routine procedures and shearing are live
and do not double-credit or double-charge.

Seed / ruleset / opening / horizon as in the README (seed 1 intended,
`realism_v1`, layer herd `H-001`; note the opening herd is a layer flock, so
the calving and sheep-shearing paths require a species-appropriate purchase),
365 days. No runtime probe.

## Evidence matrix

| # | Claim | Evidence | Class |
|---|---|---|---|
| 4.1 | `dystociaAtCalving` (Night) requires a recorded `sireBirthWeightKg`; without one it is a no-op | `src/farmbench/engine/livestock-husbandry.ts:628-676` | source-verified |
| 4.2 | `dystociaRisk` ratio ladder: ≥0.09 severe (0.65 assist / 0.30 jack loss), ≥0.07 watch (0.30 / 0.10), else routine | `src/farmbench/engine/livestock-ration.ts:597-637` | source-verified |
| 4.3 | Night caller passes persisted state to `dystociaAtCalving`; the draw is seeded by `(seed, day, year/phase, 'dystocia', herd.id)` | `src/farmbench/engine/livestock-tick.ts:1013` | source-verified |
| 4.4 | Immediate `assist_birth` recomputes the same `dystociaRisk` and derives operator skill from state only (`routineOperatorSkill`) | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:783-900` | source-verified |
| 4.5 | `assist_birth` only fires within the last 7 gestation days; a method fee (`ASSIST_FEES_CENTS`: jack/vet/section) is posted veterinary/cash, and `section` always saves the calf at dam-health cost | same; `ASSIST_FEES_CENTS` | source-verified |
| 4.6 | `parturition`/`calving` route to the dedicated `parturitionLivestock` handler; a parturition record is forecast-only, real birth authority is `breeding.daysBred` | `registry-livestock-husbandry.ts:1497-1625`; `lat.md/livestock-systems.md` | source-verified |
| 4.7 | `ROUTINE_PROCEDURES` (dehorn, castrate, tag_id, hoof_trim, dental, pen_cleaning) with cost, minSkill, welfareDelta and complicationRate | `src/farmbench/engine/routine-husbandry.ts:48-105` | source-verified |
| 4.8 | `applyRoutineProcedure` gates species, skill, qualification (dehorn/castrate), cash; rolls complication on `husbandry.routine`; doubles cost on complication and stamps a 14-day withdrawal treatment | `routine-husbandry.ts:220-360` | source-verified |
| 4.9 | `pen_cleaning` in `applyRoutineProcedure` applies `welfareDelta: 1` to `healthPct`, then calls `recordCareTask('pen_cleaning')` which adds another `healthDelta: 0.5` | `routine-husbandry.ts:335-360`; `care.ts:54-70`, `:533-596` | source-verified |
| 4.10 | `shearingYield` = floor(head) × `WOOL_LB_PER_SHEEP_SHEARING`; `applyWoolClip` mints one `WOOL-<year>-<herdId>` lot and sets `woolLastShearYearIndex` | `livestock-husbandry.ts:1879-1890`, `:2069-2135` | source-verified |
| 4.11 | `shearReliefActive` = sheep-only, 120-day `SHEAR_RELIEF_DAYS` after `care.lastShearDay`; consumed by `heatFactorForHerd` in `herdDiscipline` and the Night tick | `livestock-husbandry.ts:1841-1873`, `:234`; `livestock-tick.ts:275` | source-verified |
| 4.12 | `husbandry_task task=shear` and `shearWool` both honour `woolLastShearYearIndex` so one clip cannot be minted twice | `animal-care.ts:620-632`; `animal-enterprises.ts:344-373`; `livestock-husbandry.ts:2088-2093` | source-verified |
| 4.13 | `manage_livestock` advertises 31 actions including `breed`, `assist_birth`, `parturition`, `calving`, `dehorn`, `castrate`, `hoof_trim`, `dental`, `pen_cleaning`; these route through `registry-livestock-husbandry.ts` | `registry-livestock.ts:3660-3692`; `registry-livestock-husbandry.ts:1624-1638` | source-verified |
| 4.14 | `husbandryProcedureScore` (0..1, 365-day window) feeds welfare (`procedurePoints` ±3) and `procedureSaleMultiplier` (0.97..1.03) | `routine-husbandry.ts:186-201`; `livestock-welfare.ts:231-238` | source-verified |

## End-to-end trace

1. **Exposed** — `manage_livestock` (order 81, `M/A/E`,
   `available: livestock.length > 0`) with generated schema admitting
   `action` + all described args; the action table dispatches `breed`,
   `parturition`, `calving`, `assist_birth`, `dehorn`, `castrate`, `tag_id`,
   `hoof_trim`, `dental`, `pen_cleaning`. `husbandry_task` (order 90) handles
   `shear`.
2. **Reachable** — all read persisted herd species/health/cash; the opening
   layer flock is eligible for `tag_id`, `pen_cleaning`, `shear` (no-op for
   non-sheep in handler; `applyWoolClip` returns `WRONG_SPECIES`).
3. **Executed** —
   - `breed` → husbandry handler → `advanceHerdGestation` at Night.
   - `assist_birth` → immediate calving + risk draw.
   - `parturition` → `advanceGestation` (forecast row).
   - `dehorn` etc. → `applyRoutineProcedure`.
   - `husbandry_task task=shear` → `applyWoolClip`.
4. **Effective** —
   - calving: `dystociaAtCalving` sets `calfLost`, `damHealthPenalty`
     (10/5) on the Night tick only; immediate assist is a separate draw.
   - procedures: `complication` doubles cost, stamps a 14-day withdrawal,
     subtracts 5 `healthPct`; clean procedures add `welfareDelta` and improve
     `husbandryProcedureScore`, which raises `procedurePoints` and the
     procedure sale multiplier.
   - shearing: adds one wool lot (removes the carried wool bucket) and starts
     the 120-day heat-relief window.
5. **Observable** — `get_herd_status` publishes dam-side calving risk,
   `procedures` and withdrawal counters; `herdDecisionProjection` publishes
   `welfare.components.procedure`; `namedDeadlines` surfaces withdrawal
   deadlines; `noticeEnablingTool` maps `WELFARE`/`HERD_*` to
   `get_herd_status`/`manage_livestock`.
6. **Settled/durable** — veterinary/cash `postLedgerEntry` for procedure cost
   and complication; `finance.cashCents` from the ledger; procedure records
   bounded at 20 with `procedureSequence`; wool lot value enters inventory.
7. **Repeatable** — the annual wool gate and per-tick care guard make repeats
   idempotent; the procedure sequence increments monotonically.

## Notes / defects

- **WP-11 (Low)** — `pen_cleaning` double health credit (+1.0 welfareDelta in
  `applyRoutineProcedure` plus +0.5 from `CARE_TASK_SPECS` via
  `recordCareTask`). See findings.
- `assist_birth` and the Night `dystociaAtCalving` use different seeded streams
  and are gated by gestation window, so a single calving cannot double-charge;
  both consume the same `dystociaRisk` ladder.
- No double-credit was found for the wool clip (annual gate + lot-id guard).
