# Stage 8 — Failure modes and recovery (option)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Failure | Behavior | Result |
|---|---|---|
| Insufficient cash | `INSUFFICIENT_FUNDS` with `requiredCents` and `borrow_operating_line`; nothing posted | Pass |
| Unknown contract | `UNKNOWN_CONTRACT` | Pass |
| Bad side / strike / quantity | `VALIDATION_ERROR`; fractional quantity throws inside `openOptionPosition` and is caught by the handler (the prompt's OP-03 is resolved in current source) | Pass |
| Taken position id | `VALIDATION_ERROR` with the existing position | Pass |
| Expiry | Auto-settled; no penalty; margin released | Pass |
| Duplicate settlement | A non-open position returns zero cash and its prior realized value | Pass |
| Blocked sale | Lien guard applies to pledged lots only | Pass |

Trace: `open_option`, `settleOptionPosition`, `optionSettlementCashFlowCents`.

Prompt caveat OP-04 (`floorPriceCentsPerUnit` dead on a plain option) is now explicit: the value is echoed in `ignoredArgs` and only structured-marketing products use a floor. Recorded as Low/informational, not an open defect.
