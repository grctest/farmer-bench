# 03 — Reproduction

## Scope

`manage_livestock` `breed`/`parturition`/`calving`/`pregnancy_check`/`assist_birth`
/`colostrum`, `give_colostrum`, `schedule_sync_protocol`, `transfer_embryo`, and
`manage_livestock` `cull_advice`. Verify breeding windows, gestation, Night
resolution, newborn/colostrum state, dystocia recovery and cull economics without
caller-forged gestation or skill.

## Stage verdict

**Partially functional (source-verified).** The full breeding → gestation → calving
→ colostrum → dystocia → cull chain exists with real Night resolution, paid
advanced-reproduction protocols and a colostrum window. Residual friction: the
`parturition`/`calving` manual path and the Night `advanceHerdGestation` authority
are separate; the manual path is a work order (not a direct birth), so the agent
must be clear which path actually resolves the birth.

## Evidence matrix

| Gate | Action | Registration → availability | Handler / engine | Night caller | Persisted state | Evidence |
|---|---|---|---|---|---|---|
| Exposed | `manage_livestock breed` | `livestockToolEntries` (`livestock.ts:131`), `available: herd exists`, phase `M/A/E` | `breedLivestock` (`registry-livestock-husbandry.ts:225`) → `BREEDING_WINDOWS` | `advanceHerdGestation` on Night (`livestock-tick.ts:787`) | `herd.breeding` (`status`, `daysBred`) | source-verified |
| Exposed | `parturition` / `calving` | `HUSBANDRY_ACTION_HANDLERS` (`registry-livestock-husbandry.ts:1623`) | `parturitionLivestock` (work order `kind: 'parturition'`) | `advanceHerdGestation` | breeding clears, lactation resets | source-verified |
| Exposed | `pregnancy_check` | handler at `HUSBANDRY_ACTION_HANDLERS` | seeded read; no caller gestation | — | `breeding` remains | source-verified |
| Exposed | `assist_birth` | handler at `HUSBANDRY_ACTION_HANDLERS` | dystocia intervention, work hours | `dystociaAtCalving` | `Dystocia` notice | source-verified |
| Exposed | `colostrum` (action) / `give_colostrum` | `colostrum` in `LIVESTOCK_ACTION_HANDLERS`; `give_colostrum` separate tool | `giveColostrum` (`livestock-nutrition.ts`) | — | `colostrumStatus` window | source-verified |
| Exposed | `schedule_sync_protocol` | `advancedReproductionToolEntries` (`registry/advanced-reproduction.ts:21`), `LIVESTOCK_ONLY_TOOLS` | `scheduleSyncProtocol` (`advanced-reproduction.ts`) | `advanceReproductionNight` | sync seam + paid ledger | source-verified |
| Exposed | `transfer_embryo` | `advancedReproductionToolEntries` (:49) | `transferEmbryo` (donor genetics from ledger) | `advanceHerdGestation` | recipient `daysBred` + `embryoDonorGenetics` | source-verified |
| Exposed | `cull_advice` | `registry-livestock-depth.ts` | `cullValueCents` (`livestock-breeding.ts:87`) | — | read-only | source-verified |

## Trace detail

- **Breeding windows:** `BREEDING_WINDOWS` (`src/farmbench/engine/livestock-breeding.ts`)
  gives cow `450` days / `2.5` condition / `283` gestation days. `breedLivestock`
  checks the window; the caller cannot pass a gestation or skill. `DEFAULT_REPLACEMENT_RATES`
  gives dairy 0.30, beef 0.15.
- **Night resolution:** `advanceHerdGestation` is the live authority
  (`livestock-tick.ts:787`); `advanceGestation` is the single due-date authority.
  `gestationLossProbability` (`livestock-breeding.ts:365`) applies the actual
  sire/dam risk: baseline `0.01` + `0.06` thin/overconditioned, `0.04` below 70%
  health, `0.05` under disease, capped at `0.25`. `thiConceptionPenalty`
  (`livestock-breeding.ts:354`) lowers conception on hot days.
- **Timed AI:** `scheduleSyncProtocol` (ovsynch 10d/32000c/1.05, presynch
  14d/26000c/1.0, cosynch 7d/38000c/1.1) books one paid protocol;
  `advanceReproductionNight` resolves it on Night on the `breeding.conception`
  stream, only when still open. Feedlot is excluded as non-breedable
  (`FEEDLOT_NOT_BREEDABLE`).
- **Embryo transfer:** `transferEmbryo` charges `EMBRYO_TRANSFER_COST_CENTS`
  (250000) with `EMBRYO_TRANSFER_SUCCESS` 0.5; donor EPDs/inbreeding come from the
  persisted genetics ledger; the parturition row is `forecastOnly: true` and the
  recipient's `daysBred` is the real birth authority.
- **Calving / dystocia:** `dystociaAtCalving` models calving risk; `assist_birth`
  is the response; `Dystocia` notice published. On calving the tick resets
  `lactationDay = 0` and `scc = 80` (`livestock-tick.ts` around the dairy branch).
- **Colostrum:** `COLOSTRUM_WINDOW_DAYS` + `colostrumStatus` keep the newborn
  window closed until `daysSinceBirth` reaches the window; `get_herd_status` emits
  `COLOSTRUM_WINDOW_OPEN` when newborns are unfed and a reserve exists.
- **Cull economics:** `cullValueCents` applies `0.6 + (condition-1)/4*0.4`, so a
  thin cull realizes 60% of prime; `DEFAULT_CULL_PRICE_CENTS_PER_KG` feeds the
  sale gate. No caller price is accepted.

## Gaps

- The `parturition` handler creates a work order rather than directly resolving a
  birth; the agent may expect a direct action. Clarity is a Medium documentation
  issue, not a state bug.
- No fixed-seed 365-day reproduction budget exists (COW-01).

