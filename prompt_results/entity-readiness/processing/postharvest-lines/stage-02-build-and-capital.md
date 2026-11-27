# Stage 2 — Build and capital (postharvest lines)

Verdict: **fully functional**. Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Source symbol |
|---|---|---|
| Exposed once | `build_postharvest_line` at order 141, domain `field_work`, phase `M/A/E` | `tools/registry/crop-animal-expansion.ts:68–93` |
| Reachable | Handler rejects unknown kind before engine; cash and cap gates precede ledger | `crop-animal-expansion.ts:76–92`; `engine/postharvest.ts#buildPostharvestLine` lines 325–336 |
| Executed | Handler calls engine and returns `lineId`, `costCents`, or the exact rejection code | `crop-animal-expansion.ts:80–91` |
| Effective | Charges `profile.capitalCents` from `state.finance.cashCents` | `postharvest.ts#buildPostharvestLine` lines 334–360 |
| NAV-bearing | Appends a `StructureState` with `resaleValueCents = profile.capitalCents` | `postharvest.ts:372–382`; `engine/scoring.ts#computeNav` structures bucket |
| Observable | `get_postharvest_status` returns the new line in `lines` | `crop-animal-expansion.ts:146` |
| Durable | Idempotence guard `ALREADY_INSTALLED` and distinct eight-line `RECORD_CAP_EXCEEDED` | `postharvest.ts:328–332` |
| Economical | Failed build posts nothing: all guards precede `postLedgerEntry` | `postharvest.ts:325–360` |

## Complete trace

- **Tool/schema**: `build_postharvest_line { lineKind | kind }`; aliases resolved by `stringArgAny`.
- **Availability**: no opening-state prerequisite beyond `field_work` domain and phase; no caller can supply capital, id or capacity.
- **Handler → engine**: `buildPostharvestLine(state, kind, clock)` checks `UNKNOWN_PRODUCT`, duplicate kind, eight-line cap and cash, then posts `equipment` debit / `cash` credit of `capitalCents` and builds `POST-<year>-<n>` line plus structure.
- **Scheduler/Night**: line capacity is consumed at order time by `processHarvestLot`; no build-order scheduling is required.
- **Persisted state/invariants**: `extendedSystems.postharvest.lines` plus `structures`; `invariants-extra.ts:131` and the structure invariants hold on the appended row (source-derived; not executed).
- **Observation/alert**: line id and cost returned OK; duplicate returns `ALREADY_INSTALLED`, cap returns `RECORD_CAP_EXCEEDED`, poor cash `INSUFFICIENT_FUNDS`.
- **Ledger/NAV settlement**: one `postLedgerEntry`; cash recomputed with `accountBalanceCents(ledger,'cash')`; NAV counts the structure once via `computeNav`.
- **Evidence limitation**: single dispatcher replay and two-season persistence were **not** probed; would require operator authorization.

All applicable gates pass.
