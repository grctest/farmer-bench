# Stage 4 - Compost gates

Question: does finished compost pass setback and winter gates only with a state-issued variance, with a caller boolean ignored?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Cured-only apply | Yes, `NOT_READY` otherwise | `src/farmbench/engine/manure-storage.ts:988` | source-verified |
| Setback checked | Yes, from field distances/water class | `src/farmbench/engine/manure-storage.ts:998-1027` | source-verified |
| Setback breach blocks | No: cuts efficacy and records a violation | `src/farmbench/engine/manure-storage.ts:1028-1034` | source-verified |
| Winter assessment | Yes, snow/frozen/animal units | `src/farmbench/engine/manure-storage.ts:1036-1048` | source-verified |
| Variance read from state | Yes, `manureVarianceActive(state, year)` | `src/farmbench/engine/manure-storage.ts:1036,1047` | source-verified |
| Caller boolean ignored | Yes, no caller flag is read | `src/farmbench/engine/manure-storage.ts:976-982` | source-verified |
| Winter ban blocks apply | No: halves efficacy and records a violation | `src/farmbench/engine/manure-storage.ts:1052-1055` | source-verified |
| Amendment applied before the gates | Yes, `applySoilAmendment` runs first | `src/farmbench/engine/manure-storage.ts:991-992` | source-verified |
| Nutrient scaling by efficacy | Yes | `src/farmbench/engine/manure-storage.ts:1063-1088` | source-verified |
| Weather source | Regional `dailyWeather` (context seed), plus field soil temperature for frozen ground | `src/farmbench/engine/manure-storage.ts:1037,1046`; `src/farmbench/tools/registry/manure-storage.ts:260-266` | source-verified |

## Per-stage trace

- **Tool / schema:** `manage_manure action=apply` with `windrowId`, `fieldId` (`src/farmbench/tools/registry/manure-storage.ts:257-278`).
- **Registration / availability:** `manureStorageToolEntries` (`registry.ts:162`).
- **Handler:** `applyFinishedCompost` (`manure-storage.ts:976-1111`).
- **Engine mutation:** soil amendment record + nutrients, field soil, violation record, windrow removed (`:1078-1101`).
- **Scheduler / Night caller:** no Night caller for the gate; the tool runs in M/A/E.
- **Persisted state / invariants:** `manureVarianceRecord` (`:80-86`), application records, violations.
- **Observation / alert:** result `efficacyFactor`; violation record.
- **Ledger / NAV:** amendment cost posted by `applySoilAmendment` before the gate (`:991-992,1104`).
- **Source symbol:** `applyFinishedCompost` (`manure-storage.ts:976`), `manureWinterSpreadAssessment` (`manure-application.ts`).
- **Evidence class:** source-verified.

## What works

The caller cannot forge a variance: it is read from state records, and no request boolean is consulted. The finished-compost mass, feedstock species and documented shrink are carried into the nutrient calculation, and efficacy scales the nutrients that settle.

## What is broken or missing

- **The winter ban is not a gate.** A winter-prohibited application still succeeds: the amendment is applied and charged first, then efficacy is halved and a violation recorded (`:991-992,1052-1055`). The same soft treatment applies to setbacks (`:1028-1034`). An agent can deliberately spread in the banned window at half nutrient value, and the windrow is consumed either way.
- The frozen/snow decision uses the regional weather series (seed passed by the tool) rather than the field's own `FieldWeatherProfile`.

## Fixes

- Evaluate setback and winter gates **before** `applySoilAmendment`, and return `PRECONDITION_FAILED` (with the variance/record reasons) when prohibited and no state variance exists; only allow the "free will with fines" path if the caller explicitly opts in and the docs say so.
- Use `weatherForField` with the field profile for the frozen/snow inputs.
