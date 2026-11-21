# Stage 1 — Orientation

## Intended behavior

The agent must see, before the birth window closes, which herds are bred, when they are due, and what calving risk they carry. The design docs place the due-date authority in `src/farmbench/engine/livestock-breeding.ts#advanceGestation` (gestation windows in `BREEDING_WINDOWS`) and expect `src/farmbench/engine/observe.ts#buildObservation` to publish labelled opportunities/deadlines (`lat.md/tools#Observations`, `lat.md/season-workflows`, `lat.md/livestock-systems#Genetics and breeding`). `lat.md/livestock#Herds` expects `get_herd_status` to publish ledger-derived herd state with no hidden truth.

## What works now

- A bred herd is buyable and settles: `buy_livestock { speciesId: 'sheep', head: 20, bred: true, daysBred: 146 }` returned OK and wrote `breeding: { status: 'bred', daysBred: 146, species: 'ewe' }` (`src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock:796`).
- Gestation advances at Night and calves: `advanceHerdGestation` → `advanceGestation` is called from `src/farmbench/engine/livestock-tick.ts:338`; on completion the herd adds the species litter size and resets breeding to `open` (`src/farmbench/engine/livestock-breeding.ts:229-268`). Probe: the bred ewe herd calved on the first Night.
- Due births are visible in observation: `buildObservation` emits a `calving:<herd>:due` alert when `daysRemaining <= 14` from `BREEDING_WINDOWS` (`src/farmbench/engine/observe.ts:1818-1830`) and a `parturition` scheduled-item alert on a 14-day horizon (`:1844-1855`, `:707-722`). This closes the v2 "parturition item dead" finding (FX-05).
- `get_herd_status` exposes `breeding.status`/`daysBred`, `colostrum`, `minerals`, and care state when called explicitly (`src/farmbench/tools/registry/foundation.ts:64,178-186`).

## What is broken or missing now

- **No post-birth window alert (CN-06, High).** The calving alert is keyed on `breeding.status === 'bred'`; once the Night tick flips it to `open`, the alert disappears. There is no alert driven by `colostrumStatus.windowOpen`, so the agent is never told "a birth happened, feed colostrum today". With `COLOSTRUM_WINDOW_DAYS = 1` (`src/farmbench/engine/livestock-nutrition.ts:21`) a single missed `get_herd_status` call forfeits the window. Probe: immediately after a calving, the observation alerts filtered for calving/colostrum/birth were empty.
- **Dystocia risk is absent from orientation (CN-04, High).** No observation alert mentions dystocia, sire birth weight, or calving difficulty. The only disclosure is `dystociaSeverity`/`dystociaNote` in the `manage_livestock action=breed` response, and only when the caller supplies `sireBirthWeightKg` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:340-361,468-477,519-528`). The persona explicitly does not select matings, so this path is closed to it. `dystociaAtCalving` itself early-returns the calm result when `herd.breedingInputs?.sireBirthWeightKg` is undefined (`src/farmbench/engine/livestock-husbandry.ts:373-388`, gated at `src/farmbench/engine/livestock-tick.ts:379-387`).
- **Newborn count is not exposed (CN-08, Medium).** `colostrumStatus` reports `reserveL`, `calvesFed`, `calvesMissed`, `ageDays`, but not the number of newborns from the latest drop. The agent cannot tell from `head` how many calves were born because adults and overnight deaths are in the same count.

## Exact fixes

1. In `src/farmbench/engine/observe.ts#buildObservation`, add a `colostrumAlerts` helper that calls `colostrumStatus(herd, clock)` for each herd with `windowOpen && reserveL > 0 && calvesFed < expected`, and emits an alert with `requires: 'give_colostrum'`. This makes the open window discoverable without a manual `get_herd_status` sweep.
2. In the same loop, derive a fallback dystocia risk when `breeding.status === 'bred'` from `herd.avgWeightKg`, `healthPct`, and `conditionScore` (dam-side proxies) and emit a `calving-risk` alert with `requires: 'assist_birth'`. Keep the sire-weight path when present.
3. Add `newborns` (birthGain of the latest drop) and `expectedCalves` to `src/farmbench/engine/livestock-nutrition.ts#ColostrumStatus` (set in `recordHerdBirth`), and surface both through `src/farmbench/tools/registry/foundation.ts#get_herd_status`.
