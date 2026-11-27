# Stage 5 — Health and biosecurity (beef cow-calf)

Intent: treatments, withdrawal, disease, dystocia assistance and 2-day/2 L colostrum are live.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Treatment/withdrawal | source-verified | `livestock-health.ts#recordTreatment:35`, `#withdrawalTicksRemaining:66`; sale gate `livestock-sale-gate.ts:360-376`. |
| Disease/welfare | source-verified | `advanceHerdDisease:151`, `herdWelfare:88`. |
| Colostrum window | runtime-probed + source-verified | `COLOSTRUM_WINDOW_DAYS=2` (`livestock-nutrition.ts:28`), `COLOSTRUM_LITRES_PER_CALF=2` (`:26`); `colostrumStatus:326-345` sets `windowOpen = ageDays<=2`; `giveColostrum:406+` live via `registry-livestock-followups.ts:845`; missed calves tracked in state. |
| Dystocia/vet | source-verified | `manage_livestock microclimate/parturition(assist)` schema (`tools/livestock/livestock.ts:90`); `callVetLivestock:924`; `parturition` handling. |

## Works / gaps
Colostrum is a real timed action with state consequences; missed window reduces calf health via `colostrumMortalityInputs`. Dispatcher probe not run.

## Fix / regression
Expose `colostrumWindowDaysLeft` and `newbornsUnfed` in observation. +: 2 L within 2 d → calf health; −: missed window → higher calf mortality.
