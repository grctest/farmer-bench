# 14 Stage 4 — Growth window (Night)
Source-only; seed 1 frame, 365 d, runtime not re-probed.

| Check | Evidence | Symbol | Verdict |
|---|---|---|---|
| Canonical caller | `createAquacultureSystem` systems.ts:112-122 wraps `advanceAquacultureNight(state, context.completedClock, systemSeed)`; included **unconditionally** in `createStandardSystems` :188 and in `standardSystemNames` :144, between apiary and machinery — matches `CANONICAL_SYSTEM_ORDER` aquaculture slot tick.ts:41 | `createStandardSystems`, `standardSystemNames`, `runTick` tick.ts:87 | **pass — single live caller** |
| No double-advance | `advance_aquaculture_night` tool crop-animal-expansion.ts:808ff is `readOnly:true`, returns `{previewOnly:true, projectedGrowthDays}` and **never mutates** (invoke returns input state). Engine itself also no-ops unless `clock.phase==='night'` animal-enterprises.ts:832 and a stocked pond exists :833-838 | `advance_aquaculture_night` (tool) vs `advanceAquacultureNight` (engine) | pass (prompt F14 double-advance concern: closed in current source) |
| Growth arithmetic | +1 growthDay/Night when health≥50 and ration≠under (0.5 under) :939-943, capped at `FISH_GROWTH_DAYS=120` :55; maturity stamps year/day :944-949; `fishPondStatus` uses persisted growthDays not calendar elapsed :402-410 (ration-stunted pond cannot look mature) | `advanceAquacultureNight` :827 | pass (source arithmetic: 120<365) |
| Mortality/health | daily rate 0.005×(1+stress) :923, survival floored 40% :925-928, integer survivors recomputed from survival ratio :929-935 (no double-count at harvest, see stage 5), deaths charged disposal 5 c/fish :937 (`POND_MORTALITY_DISPOSAL_CENTS_PER_FISH` :117); health 30-100 band with care/water/disease terms :907-917 | same | pass |
| Water/oxygen/disease | shared-water allocation factor across ponds :869-884; oxygen from weather/density unless aerated today :950-962; disease from health/survival/oxygen + shared exposure unless treated today :976-996; alerts at oxygen<60 / disease≥50 (constants :127-129) | `pondOxygenPct` :532, `pondDiseasePressure` :554 | pass |
| Structure wear | matching `structures[]` entry aged ≤10 pts/Night by health+shortage :1007-1019 area; repairable via manage_fish_pond repair | same | Effective: pass |
| Season notices | `POND_SEASON` notice at `POND_SEASON_START/END_DAY` :855-863, unique ids :841-854 | same | Observable: pass |
| Agent action needed? | No — Night advances stocked ponds automatically; care/aerate/treat only modulate health/stress. A neglectful agent still grows fish (health floor 30, survival floor 40%), slower validity only if health<50 (growth 0 that night :942) | same | pass |

Invariants: `runTick` asserts state invariants after all systems tick.ts:116-118; aquaculture seam validated by `assertExpansionState` invariants-extra.ts (prompt-cited symbol; existence via prompt+lat, line-read Not verifiable — labelled as such).
