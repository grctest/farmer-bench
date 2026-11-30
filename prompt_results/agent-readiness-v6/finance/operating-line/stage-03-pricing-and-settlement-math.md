# Stage 3 — Pricing and settlement math

**Entity:** `operating line` · **Verdict: Functional (OL-03 resolved)**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `borrow_operating_line` (`tools/registry/finance.ts:265`) | source-verified |
| Handler | integer check (`:270-277`), limit gate (`:280-295`) | source-verified |
| Engine mutation | `finance.ts#borrowOperatingLine:233-269` posts cash/debt pair | source-verified |
| Engine validation | `ToolInputError` for non-integer (`:238-240`) | source-verified |
| Ledger / invariant | `ledger.ts#validateEntries:416` safe-integer check | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Prime+rating pricing from state | `credit.ts#creditRateBps:677`, `lending-night.ts:78-84` | source-verified | Effective | PASS |
| Fractional draw cannot reach ledger as TypeError | `finance.ts:238`, `tools/finance.ts:271` | source-verified | Executed | PASS (OL-03 resolved) |
| One balanced cash/debt pair | `finance.ts:250-269` | source-verified | Settled | PASS |

**Gates:** all PASS.

**Findings:** None open here. OL-03 (was Medium) is **resolved** — `VALIDATION_ERROR` at the tool boundary and `ToolInputError` at the engine boundary. OL-02 (rate not widened by standing) is tracked at stage 6.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
