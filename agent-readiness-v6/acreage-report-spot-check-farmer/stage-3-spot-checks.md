# Stage 3 — Spot checks — acreage-report spot-check

## Stage verdict

Partially functional.

## Scope

On payment day, trace `acreageSpotCheck` against `fsaPlantedAcresForCrop` evidence from standing crop, current-year field history or base-acre fallback; verify 5% tolerance, over/under-filing codes, zero-planted behavior and withheld-payment notices.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `get_fsa_payment` `finance.ts:1026`, `*`; payment day `FSA_PAYMENT_DAY = 215` | Exposed | source-verified |
| Provider schema / fallback / aliases | crop/year aliases admitted | Admits keys | source-verified |
| Dispatcher validation | `validateToolArgs` | Enforced | source-verified |
| Handler | `fsaPaymentReadout` `engine/fsa.ts:58` calls `acreageSpotCheck` `:90` | Real handler | source-verified |
| Engine mutation | `postFsaArcPlc` `programs.ts:1114` at Night `lending-night.ts:109` | Mutates cash/notices | source-verified |
| Scheduler / Night caller | `settlementSweepsNight` `lending-night.ts:89` | Runs | source-verified |
| Persisted state / invariants | payment keyed per crop/year | Guarded | source-verified |
| Observation | `verification` readout with `plantedSource` | Observable | source-verified |
| Ledger / NAV / scoring | `FSA_SPOT_CHECK_FAILED` notice withholds payment | Settled | source-verified |

## Positive path

`fsaPlantedAcresForCrop` (`programs.ts:773`) derives truth from standing crop/history/base acres; `FSA_ACREAGE_SPOT_TOLERANCE_PCT = 5` (`:644`) is applied identically in the preview (`fsa.ts:88-93`) and Night settlement (`programs.ts:1140`), so a truthful report passes and pays.

## Negative / guard path

A harvested crop leaves no standing evidence and can trip a withheld-payment notice unless the history fallback supplies acres; no runtime A/B verified over/under-filing codes or zero-planted behavior at the payment boundary.

## Exact citations

- `src/farmbench/engine/programs.ts#fsaPlantedAcresForCrop` (`:773`)
- `src/farmbench/engine/programs.ts#acreageSpotCheck` (`:1260`)
- `src/farmbench/engine/programs.ts#FSA_ACREAGE_SPOT_TOLERANCE_PCT` (`:644`)
- `src/farmbench/engine/programs.ts#postFsaArcPlc` (`:1114`)
- `src/farmbench/engine/fsa.ts#fsaPaymentReadout` (`:58`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| — | — | No spot-check-specific open finding; preview and settlement share the same evidence helper. |
