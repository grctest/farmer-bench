# Stage 4 — Weather and thermal conditions (beef cow-calf)

Intent: THI suppresses intake, conception and gain; observation warns of heat windows.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Heat intake | runtime-probed | `heatIntakeFactor(38)=0.7`, humidity uplift bands at `livestock-ration.ts:817-844`. |
| Tick consumption | source-verified | `livestock-tick.ts:236-237,739`; `livestock-husbandry.ts:214`. |
| Breeding impact | source-verified | `advanceHerdGestation:233`, `BREEDING_WINDOWS:36` and `advanceHerdDisease:151` consume herd state; heat-driven condition loss feeds `breedingReady`. |
| Observation | source-verified | observe-alerts heat bands; no dispatcher probe. |

## Works / gaps
Thermal load is numeric; early embryonic loss is modeled through disease/condition state rather than a dedicated THI→loss symbol found by name. Record as partial (Medium) if the prompt requires an explicit THI conception penalty.

## Fix / regression
Add explicit `thiConceptionPenalty` to breeding state and observation. +: moderate THI → normal conception; −: heatwave → lower conception and intake.
