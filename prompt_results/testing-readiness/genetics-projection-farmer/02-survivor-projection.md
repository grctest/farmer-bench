# Seam 2 — the mortality projection stays separate from the settlement curve

## Design contract

- `lat.md/livestock.md#Herds`: `survivorsAfterDays` projects surviving head from
  the calibrated baseline and is advisory only; live mortality settles only
  through `settleMortality`, which settles integer head loss and mortality debt.
- `lat.md/livestock-systems.md#Genetics and breeding`: `gestationLossProbability`
  and `advanceHerdGestation` are the live read/settlement; `projectHerdStructure`
  and `replacementRate` are projections.

## Source anchors

| Anchor | Role |
|---|---|
| `src/farmbench/engine/calibrated-livestock.ts#survivorsAfterDays` (292) | Pure `head * (1 - dailyMortalityRate) ** days`; `assertNonNegative`; returns a float. |
| `src/farmbench/engine/calibrated-livestock.ts#cohortSurvivorProjection` (303) | Wraps `survivorsAfterDays` and tags `advisoryOnly: true`. |
| `src/farmbench/engine/livestock.ts` (line 5) | Barrel re-exports `cohortSurvivorProjection`, `feedForGainKg`, `manureForDays`, `SPECIES_LIFECYCLE_BASELINES` — **not** `survivorsAfterDays`. |
| `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` (383) | Live integer settlement with `mortalityDebt` carry; reads `dailyMortality` and hazard rates, not `survivorsAfterDays`. |
| `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (731) | Night settlement caller inside `updateLivestock`. |
| `src/farmbench/engine/calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES` | `layer.dailyMortalityRate = 0.0002` (line 103), `broiler = 0.0002`. |

### Caller audit

- `survivorsAfterDays` occurrences in `src/`: declaration (292) and its own use
  inside `cohortSurvivorProjection` (313). **0 live tick callers.**
- `cohortSurvivorProjection` occurrences in `src/`: only the barrel re-export in
  `src/farmbench/engine/livestock.ts:5`. **0 consumers in `src/`.**
- `settleMortality` is called only from the live `advanceHerdForTick` path; it
  never reads the calibrated survivor projection.

## Runtime probe (seed `1`)

| Observation | Value |
|---|---|
| `survivorsAfterDays('layer', 60, 1)` | `59.988` |
| `survivorsAfterDays('layer', 60, 365)` | `55.775642583573976` |
| `survivorsAfterDays('broiler', 1000, 365)` | `774.4598450528006` |
| `cohortSurvivorProjection('broiler', 1000, 63)` | `{ head:1000, projectedSurvivors:956.843…, projectedLosses:43.156…, advisoryOnly:true }` |
| Actual `H-001.head` after one `advance_one_day` tick | `60 → 57` (3 head lost) |
| Actual ledger write-off for that loss | `POST-000007`, debit `losses` 2400 / credit `livestock` 2400 |
| `assertStateInvariants` after tick | passes |
| Injected float projection (`head = 59.988`) | rejected: `state contains a negative or unsafe quantity: livestock.H-001.head=59.988` |
| Injected rounded projection (`head = 1_000_000_000`) | **accepted** by `assertStateInvariants` |

The live loss (3 head, 2400 c) cannot come from the projection: the calibrated
one-day expectation for this layer herd is `59.988` (a fractional loss of
~0.012 head), and the projection returns a float that the positive-quantity
invariant would reject as state. The actual write-off is an integer settled by
`settleMortality` and posted to the ledger with a mortality memo.

## Findings

1. **Curves stay separate (pass, runtime-probed).** No tick path reads the
   survivor projection; live mortality settled through `settleMortality` to an
   integer head loss and a matching ledger write-off.
2. **Prompt/barrel mismatch (low, source-verified).** The audit prompt says
   `survivorsAfterDays` is "barrel-exported with `cohortSurvivorProjection`
   through `livestock.ts`". In the current tree only `cohortSurvivorProjection`
   is re-exported there; `survivorsAfterDays` is reachable only via
   `calibrated-livestock.ts`. No functional impact, but documentation/tooling
   should not cite a non-existent barrel export.
3. **No whole-number head guard (medium/low, runtime-probed).** See
   `findings-and-fixes.md` F2: the invariant rejects the float projection but
   accepts a rounded/inflated head on an un-housed herd.

## Evidence classes

- Source/caller claims: `source-verified`.
- Numeric projection values, tick loss and ledger posting: `runtime-probed`.
