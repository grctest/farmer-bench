# Stage 2 — Cull signals

## Stage verdict

Partially functional. Cull value is engine-derived from weight, condition and catalog price, and caller price/class/lateness arguments are ignored or can only worsen the quote; derived cull classes are advisory in the read path (source-verified; runtime not re-probed).

## Scope

Trace state-derived cull class, weight/condition value, dry-off timing, SCC and lateness; verify caller labels can only worsen, never upgrade, the quote.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `cull_livestock` at `src/farmbench/tools/registry/animal-care.ts:623`; `manage_livestock action=sell` via `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`; both M/A/E. | source-verified |
| Provider schema / fallback / aliases | `cull_livestock` admits `priceCentsPerHead`/`priceCentsPerKg`, `cullClass`, `monthsLate` but these are ignored or conservative. | source-verified |
| Dispatcher validation | `validateToolArgs` over closed fallback; sale gate rejects blocked herds. | source-verified |
| Handler | `src/farmbench/tools/livestock/registry-livestock.ts#cullQuoteForHerd` (:1213+) derives a quote from `cullValueCents`, `defaultCullPriceCentsPerHead` and `shouldDryOff`. | source-verified |
| Engine mutation | `src/farmbench/engine/livestock-breeding.ts#cullValueCents` (:78-98), `#defaultCullPriceCentsPerHead` (:136-155), `#DEFAULT_CULL_WEIGHT_KG` (:104-112); `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd`; `src/farmbench/engine/dairy-operations.ts#shouldDryOff`. | source-verified |
| Scheduler / Night caller | Weight and condition accrue Nightly in `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`. | source-verified |
| Persisted state / invariants | `avgWeightKg`, `conditionScore`, `healthPct`, `scc` on `HerdState`; invariants bound these values. | source-verified |
| Observation | `get_herd_status` publishes `avgWeightKg`, `weightEstimated`, `conditionScore`, `scc`, `lactationDay`. | source-verified |
| Ledger / NAV / scoring | Quote feeds `cull_livestock`/sale settlement; `postLedgerEntry` posts cash once; `scoreFarmRun` reads herd value. | source-verified |

## Positive path

A heavy, well-conditioned cow earns a higher engine quote; a caller-supplied low price can only reduce the payout, and a late/dry tag is disclosed without upgrading value.

## Negative / guard path

Unknown herd → `UNKNOWN_HERD`; sale gate blocks standstill/quarantine/withdrawal/certificate cases before settlement.

## Citations

`src/farmbench/tools/livestock/registry-livestock.ts#cullQuoteForHerd` (:1213+); `src/farmbench/engine/livestock-breeding.ts#cullValueCents`, `#defaultCullPriceCentsPerHead`; `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd`; `src/farmbench/tools/registry/animal-care.ts:623`.

## Stage findings

- No caller-controlled cull-value defect confirmed; the stage remains partial only because runtime was not probed.
