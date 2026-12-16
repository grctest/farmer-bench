# Stage 8: Failure modes and recovery

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | One process tool and two sale tools | `value-added-processing.ts:887` |
| Reachable | Each guard below | same |
| Executed | Guard returns a code with unchanged state | `:894-1031` |
| Effective | Insufficient source `UNKNOWN_ID`/`INVALID_QUANTITY`; six-line cap `RECORD_CAP_EXCEEDED`; stale graded lot `EXPIRED_PRODUCT`; lien block at sale; duplicate kind `ALREADY_INSTALLED` | `:896-1038`, `:972-974`, `:903-908`, `:752` |
| Observable | Specific codes, `enablingTool` where applicable | same |
| Settled | No cash or lot on a refused call | same |
| Repeatable | **Duplicate batch action is not keyed** | F-02 |

## Trace and notes

- Caller price: there is no price argument; the sale price comes from the register (`finishedGoodPriceCentsPerKg`).
- A blocked lien sale returns `SALE_REQUIRES_LIEN_RELEASE` with the enabling tool at the direct outlet (`lat.md/finance.md#Lender covenants and collateral`).
- **F-05 (Low):** `UNKNOWN_ID` is used for both an unknown line and an unknown lot (`value-added-processing.ts:896-899`), so the rejection does not say which reference failed.
- Recovery after the six-line cap requires retiring a line; no tool path is documented in the readout.

Findings: F-05.
