# Stage 7 — Profit — conception-to-weaning

## Stage verdict

Not verifiable.

## Scope

Compare managed versus neglected reproduction under a fixed seed through service/assist/neonatal costs, surviving head, growth, sale receipts, herd NAV and forced-liquidation value; verify a second cycle where the horizon permits and terminal settlement.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | breeding/neonatal/sale tools M/A/E | Exposed | source-verified |
| Provider schema / fallback / aliases | reproduction keys admitted | Admits keys | source-verified |
| Dispatcher validation | `invokeTool` idempotency/cash gate | Enforced | source-verified |
| Handler | breed/assist/colostrum/sell handlers | Real handler | source-verified |
| Engine mutation | fees, reserve consumption, mortality, sales | Mutates | source-verified |
| Scheduler / Night caller | Night reproduction + livestock tick | Runs | source-verified |
| Persisted state / invariants | `assertLivestock`, `assertStateInvariants` | Guarded | source-verified |
| Observation | herd/growth/window readouts | Observable | source-verified |
| Ledger / NAV / scoring | `livestockNavValueCents` `zone-observability.ts:304` in `scoring.ts:390`; reference artifact | Settled | committed-artifact |

## Positive path

Managed colostrum changes neonatal survival through `colostrumMortalityInputs`, surviving head carry herd value into `livestockNavValueCents`, and sales settle once through the authoritative gate. Birth/death movement rows and vet fees post to cash.

## Negative / guard path

No fixed-seed managed-versus-neglected calf-crop A/B was executed, no calf-crop NAV bucket exists, and there is no weaned-head revenue (CW-01). The reference is negative on seed 1.

## Exact citations

- `src/farmbench/engine/zone-observability.ts#livestockNavValueCents` (`:304`)
- `src/farmbench/engine/scoring.ts` (`:390`)
- `src/farmbench/engine/ledger.ts#postLedgerEntry`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`
- `docs/reference/scripted-year-baseline.json`

## Evidence labels

committed-artifact; source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| CW-06 | High | No managed-versus-neglected calf-crop counterfactual or calf-crop NAV bucket; seed 1 negative. |
