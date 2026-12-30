# Stage 12 — Profit, invariants and repeatability

**Stage verdict: Not verifiable for economic viability (no fixed-seed 365-day run); source-derived durability is partial (year-boundary persistence is by design; silo and fill/draw loops are not complete).**

## Technical support vs economic viability

| Dimension | Result | Basis |
|---|---|---|
| Technical support | **Partially functional** | source-verified: hopper-bin loop live; silo structure missing (F-01/F-02); fill/draw vocabulary inert (F-03) |
| Economic viability | **Not re-probed** | no fixed-seed 365-day dispatcher run performed |
| Reference profitability | not used as evidence | per prompt |
| Single-seed profitability | not established | — |

## Reconciliation (source-derived only)

| Cost / gain | Source | Value |
|---|---|---|
| Bin prep | `BIN_PREP_COST_CENTS` | 2,500¢ + 2 owner hours, fresh 180 d |
| Bait | `STORAGE_PEST_BAIT_COST_CENTS` | 4,000¢, 90 d |
| Aeration fan | `AERATION_FAN_COST_CENTS_PER_HOUR` | 120¢/h, 24 h/day cap |
| Night shrink | `grainNightShrinkLoss` | baseline 0.001/day, ×0.6/0.45/1.0 prep, ×1.25 failed |
| Wet-bin shrink | `WET_BIN_SPOILAGE_RATE_PER_HOUR` | hourly, capped by wet-holding clock |
| Heating loss | `SILO_HEATING_LOSS_RATE_PER_DAY` | 0.002/night when predicate holds |
| Grade decay | `grainGradeAfterStorageDays` | US1→US2 60 d, →US3 120 d, →sample 240 d |
| Structure sale | `sell_structure` | gross 800,000¢ @ cond 70, net 761,000¢ |
| Failed-structure step | `FAILED_BIN_SPOILAGE_STEP` | 0.25 (1.25×, capped 2.0) |
| Mycotoxin sample gate | `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` | 50 |

## Invariants and persistence across tick / year boundary

| Check | Result | Source | Evidence |
|---|---|---|---|
| `runTick` runs events → scheduler → markets → scoring → observation | yes | `tick.ts:30-47` | source-verified |
| structures survive phase and year roll | yes — `advancePhase` only touches the clock | `clock.ts:112-145` | source-verified |
| prep freshness carries across the year boundary | yes by absolute `yearIndex*365+day` arithmetic | `storage-logistics.ts:804-835` | source-verified |
| stored lots, wet clocks, grade memory persist | yes — inventory is untouched by `advancePhase` | `state/types.ts` | source-verified |
| `postLedgerEntry` posts once per keyed action | yes | `ledger.ts:150` | source-verified |
| `scoreFarmRun` counts structures + stored grain | yes | `scoring.ts:852`, `:884`, `:1408` | source-verified |
| `assertStateInvariants` runs on post-invoke state | yes | `runner/dispatcher.ts:1660` | source-verified |
| second storage year repeatable | partially — bin prep clock/condition/grades persist; **silo year impossible** (F-01) | `storage-logistics.ts`; `scenario.ts` | source-verified |
| year boundary crossed in a 365-day run | no — 365 days = 1,460 ticks stays in yearIndex 0 | `clock.ts:112-145` | source-verified (arithmetic) |

## Guard-path checks (source-derived)

| Guard | Expected | Result |
|---|---|---|
| overfill | refused, state unchanged | yes |
| wet lot | wet-holding clock, hourly loss | yes |
| failed bin | 1.25× Night shrink + `STRUCTURE_FAILED` on store | yes (grain_bin) |
| failed silo | should raise shrink | **no** (F-02) |
| unsafe entry | `ENTRY_DENIED` with reasons | yes |
| second sale | `UNKNOWN_STRUCTURE` / `structureInUse` | yes |

## Notes

- A 365-day run does not cross the year boundary (day 365 → next year only on
  the following tick), so "second storage year" is only provable by a 730-day
  run or state-carry test; the prep clock's absolute ordinal arithmetic is
  year-safe by inspection.
- No runtime probe was executed, so no claim of terminal-state success is made.
