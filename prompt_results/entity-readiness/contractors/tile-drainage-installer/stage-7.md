# Stage 7 — Cancellation, penalties and failure modes

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Failure | Refusal | Source | Non-destructive |
|---|---|---|---|
| Week-38 exhaustion | `CONTRACTOR_UNAVAILABLE` | `machinery.ts:2483-2497` | Yes |
| Missing field / wrong phase | `UNKNOWN_FIELD` / phase gate | `machinery.ts:2089-2092`; `registry.ts:667-671` | Yes |
| Already tiled / frozen | `VALIDATION_ERROR` | `machinery.ts:2137-2152`, `2867-2872` | Yes |
| Below quote | not applicable (offers overridden) | `machinery.ts:2310-2314` | — |
| External labour off | `EXTERNAL_LABOR_DISABLED` | `dispatcher.ts:1016-1029` | Yes |
| Cancellation | 25% + −3 | `machinery.ts:3053-3104`; `coop-system.ts:501-559` | Balanced |

## Trace
`cancel_contractor_booking` charges 25% of locked cost and applies −3 (`machinery.ts:3075-3104`; `coop-system.ts:511-557`). Expired or missed-window bookings forfeit similarly (`914-962`). A tiling effect is never minted on a refusal: `contractorTileInstallEffect` returns `null` for an already-tiled/frozen field and the caller refuses before any ledger posting (`machinery.ts:2867-2872`). No drainage effect, cash or crew-days are minted on guard paths.

## Verdict
**Functional** for the cancellation/penalty protocol; the "below-quote" case is moot because offers are ignored.
