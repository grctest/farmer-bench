# Stage 6 — Receivables — acreage-report spot-check

## Stage verdict

Partially functional.

## Scope

Distinguish FSA cash-at-payment from extended-program receivables; trace `fsaReceivableValuation`, `fsaNetPaymentCents`, scheduled grant receivables, `grantReceiptsNight`, haircuts, rollover and NAV treatment.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `get_fsa_payment` read; grant tools M/A/E | Exposed | source-verified |
| Provider schema / fallback / aliases | crop/year aliases admitted | Admits keys | source-verified |
| Dispatcher validation | `validateToolArgs` | Enforced | source-verified |
| Handler | `fsaReceivableValuation` `programs.ts:264` used at `:1212` | Real handler | source-verified |
| Engine mutation | `postFsaArcPlc` cash at payment; `fsaNetPaymentCents` at `programs.ts:1210` | Mutates cash | source-verified |
| Scheduler / Night caller | `settlementSweepsNight` `lending-night.ts:89`; `grantReceiptsNight` `transfers-night.ts:192` | Runs | source-verified |
| Persisted state / invariants | receivable keys, `assertStateInvariants` | Guarded | source-verified |
| Observation | `get_fsa_payment` gross/net breakdown | Observable | source-verified |
| Ledger / NAV / scoring | `fsaReceivableValuation` haircut on pending balance; NAV via `scoreFarmRun` | Settled | source-verified |

## Positive path

`postFsaArcPlc` (`programs.ts:1114`) pays one amount per crop/year using `arcPaymentCents`/`plcPaymentCents` and `fsaNetPaymentCents` (`calibrated-finance.ts:267`), with sequestration from `FSA_CALIBRATED_RULES`. Extended-program receivables carry a published `fsaReceivableValuation` haircut and settle through `grantReceiptsNight`.

## Negative / guard path

`fsaSignupOpen` (`calibrated-finance.ts:250`) is published in the readout (`fsa.ts:108`) but not enforced as a hard signup-window gate, so a payment can be modeled outside the calibrated day-259–345 window. No runtime probe verified haircut-on-pending-balance timing.

## Exact citations

- `src/farmbench/engine/programs.ts#fsaReceivableValuation` (`:264`)
- `src/farmbench/engine/calibrated-finance.ts#fsaNetPaymentCents` (`:267`)
- `src/farmbench/engine/calibrated-finance.ts#fsaSignupOpen` (`:250`)
- `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` (`:89`)
- `src/farmbench/engine/finance/transfers-night.ts#grantReceiptsNight` (`:192`)
- `src/farmbench/engine/programs.ts#postFsaArcPlc` (`:1114`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| — | — | No receivables-specific open finding; calibrated netting and haircut are live in source. |
