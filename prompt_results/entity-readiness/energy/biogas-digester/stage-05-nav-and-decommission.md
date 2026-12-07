# Stage 5 — NAV and decommission

## Stage question

Does `digesterNavDeltaCents` reach `computeNav`/`computeDetailedNav` once, and is the digester not double counted with power or environmental-quality NAV buckets?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | NAV read tools registered. |
| Reachable | Pass | source-verified | Standard scoring path. |
| Executed | Pass | source-verified | `computeNav` reads structures and payables. |
| Effective | Partial | source-verified | The digester's structure and payable are priced, but the advertised delta is not used. |
| Observable | Pass | source-verified | `structures` and obligations appear in the breakdown. |
| Settled & durable | Pass | source-verified | Recomputed from persisted state each read. |
| Repeatable | Pass | source-verified | Pure. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| `digesterNavDeltaCents` definition | `#digesterNavDeltaCents` 927-933 | source-verified | `revenue + 0.6×capital − capital = 200,000`. |
| Callers | 981 (`SCALE_NOT_MET` data), 1080 (`build_digester` data), `observe-views.ts`:1268 (gate) | source-verified | **No `computeNav`/`computeDetailedNav` caller** (BG-01). |
| Structure enters NAV | `scoring.ts#collectRawSums` 584-590 | source-verified | resale 1,200,000 at full condition. |
| Decommission enters obligations | `#outstandingObligationsCents` 1274-1304 | source-verified | payable 200,000 reduces NAV. |
| Actual build NAV change | arithmetic from the ledger posts | source-verified | −2,000,000 + 1,200,000 − 200,000 = −1,000,000¢. |
| No power-bucket double count | power continuity applies only to `automationCapitalCents` (scoring 474-479); digester is in structures | source-verified | No overlap. |
| No environmental double count | digester is not in `environmentalQualityBreakdown` | source-verified | No overlap. |

## Trace

`build_digester` → ledger (equipment/cash; losses/payable) → `structures[]` entry + `DigesterState` → monthly wear / fire damage → `computeNav` → `structures` bucket (resale basis − condition write-down) + `obligations` (payable) → `total` → `computeDetailedNav` → `get_nav_breakdown`.

## Source-verified specifics and gaps

- BG-01: the helper reports +200,000¢ while NAV falls by 1,000,000¢ at build. It counts one year of revenue as an asset and ignores the decommission payable. It is an advisory readout only; the actual ledger and NAV are correct.
- No double counting with the power-continuity or environmental-quality buckets was found.
