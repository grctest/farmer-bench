# Gate 8 - Valued and refused correctly

| Trace field | Evidence |
|---|---|
| Public tool/action | milk sale, alternate outlets |
| Engine | `dairy-operations.ts#milkOutletBlock` (grade, hold, quarantine, tank-temperature dump) -> shared lot gate; `milkSettlementMultiplier`/`milkSettlementValueCents`; alternate payable capped at 1.0 while the processor may reach 1.25. |
| Buyer refusal | blocked lot pays zero at every outlet with disposal cost. |
| Caller labels | ignored. |
| Ledger/NAV | one settlement |
| Exact source symbol | `dairy-operations.ts#milkOutletBlock` |
| Evidence class | source-verified |

**Verdict: PASS.** Refused milk cannot be laundered through a weaker outlet.
