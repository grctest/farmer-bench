# Stage 2 — Colostrum

## Stage verdict: Partially functional

`give_colostrum` and `manage_livestock action=colostrum` reach a real two-day-window state transform that changes neonatal mortality, but feeding is free and cycle counters do not reset across years.

## Scope

Trace `give_colostrum` and `manage_livestock action=colostrum` aliases: herd selection, litres/calves, two-day window, reserve consumption, fed/missed counts and survival effect.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | standalone `give_colostrum` foundation `*`, `manage_livestock` livestock `*`, follow-up aliases `colostrum`/`feed_colostrum` (registry-livestock-followups.ts:1058-1060) | source-verified |
| Provider schema/fallback/aliases | `litres`, `calves`, `litresPerCalf`, `herdId`/`herd_id` admitted | source-verified |
| Dispatcher validation | herd prerequisite, alias normalization, night mutation lock | source-verified |
| Handler | `colostrumFollowup` passes litres/calves/litresPerCalf to `giveColostrum` (registry-livestock-followups.ts:726-745) | source-verified |
| Engine | `COLOSTRUM_WINDOW_DAYS=2` (livestock-nutrition.ts:27), `colostrumStatus` (306), `giveColostrum` clamps calves/litres and increments fed/missed (366-419) | source-verified |
| Night caller | `colostrumMortalityInputs` (327-342) called by `herdSufficiency` (livestock-tick-helpers.ts:296) and applied in the tick | source-verified |
| Persisted state/invariants | `herd.colostrum` bounded safe integers in `assertLivestock` (invariants-livestock.ts:89-94) | source-verified |
| Observation | `colostrum:window` alert names `give_colostrum` | source-verified |
| Ledger/NAV/scoring | no ledger entry or inventory consumption in `give_colostrum` | source-verified |

## Positive path

A birth seeds a colostrum reserve; feeding within two days raises `calvesFed`, improves `neonatalCover`, and lowers the neonatal mortality term on the next Night tick.

## Negative/guard path

Feeding after the window returns `allowed:false` with no mutation; partial reserve produces `missedCalves` and higher neonatal loss.

## Findings

- **CN-C (Medium):** `recordHerdBirth` (livestock-nutrition.ts:345-363) keeps `newborns: Math.max(prior.newborns, ...)` and `giveColostrum` accumulates `calvesFed`; a second calving year inherits the prior cycle's counts, inflating coverage. Fix: reset `newborns`, `calvesFed`, `calvesMissed` when `lastBirthYearIndex` advances to a new year.
- **CN-D (Medium):** `colostrumFollowup` posts no ledger and consumes no `colostrum-replacer` lot; fix by posting a balanced per-litre veterinary entry (or consuming a purchased lot) and returning `costCents`.

Source label: source-verified throughout. No runtime probe was run.
