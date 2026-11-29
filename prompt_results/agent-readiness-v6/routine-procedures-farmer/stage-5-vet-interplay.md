# Stage 5: Vet interplay — routine-procedures-farmer

## Stage verdict

Fully functional

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | `call_vet`/`pregnancy_check`/`assist_birth`/`treat` registrations | source-verified |
| Reachable | Herd, vet account, certification | source-verified |
| Executed | Shared `recordTreatment` + `withdrawalTicksRemaining` | source-verified |
| Effective | Shared withdrawal state and ledger truth | source-verified |
| Observable | Withdrawal blocks sale with specific code | source-verified |
| Settled | Ledger-derived cash posted once | source-verified |
| Repeatable | Unique treatment ids | source-verified |

## Trace (source-verified)

Routine complications and vet/birth actions share `recordTreatment`, withdrawal state and ledger truth; `checkLivestockSaleAllowed`/`livestockSaleGate` block the appropriate products while a withdrawal is active.

## Positive path

A treated complication blocks sale until withdrawal clears.

## Negative / guard path

A clean procedure leaves no withdrawal and no sale block.

## Exact source symbols

- `engine/livestock-health.ts#recordTreatment#checkLivestockSaleAllowed`
- `engine/livestock-husbandry.ts#assessTreatmentPrecision`
- `engine/scoring.ts#environmentalQualityBreakdown`

## Stage finding

- None.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.
