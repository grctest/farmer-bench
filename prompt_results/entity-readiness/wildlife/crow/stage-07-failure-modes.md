# Stage 7 — Failure modes and recovery

**Verdict: Partial.** All six required paths fail closed without mutating cash in current source, but two are misleading to an agent (hidden-pressure fallback and an ignored alias), and one lacks an actionable season disclosure.

## Evidence matrix — six required failure modes

| Failure mode | Rejection / result | Source symbol | Non-destructive? | Recoverable? | Evidence class |
|---|---|---|---|---|---|
| Out-of-season sighting | `NO_WILDLIFE_OBSERVATION` (unseamed all-zero draw, no charge, `enablingTool:'plant_field'`); on an already-seamed field the zero read is recorded and charged — see CRW-06 | `tools/registry/wildlife.ts` lines 78–93; `wildlife.ts#wildlifeObservation` lines 242–244; `#recordWildlifeObservation` lines 796–803 | Yes (no charge only when unseamed) | Yes (plant a host crop / wait for season) | source-verified |
| Stale observation | `observedPressure: null`, `stale: true`, confidence from age; but status/install fall back to hidden pressure — CRW-01/02 | `wildlife.ts#observedWildlifePressureStatus` lines 586–622; tool lines 204–219; install lines 691–695 | Yes (read path), but cash decision can be driven by hidden state | Yes (re-scout) | source-verified |
| Four-control cap | `RECORD_CAP_EXCEEDED` before any ledger post | `wildlife.ts#installWildlifeControl` lines 681–683 | Yes | Yes (controls expire, freeing slots) | source-verified |
| Insufficient cash | `INSUFFICIENT_FUNDS` (scout: `borrow_operating_line` enabling tool; install: before ledger post) | tool lines 49–58; engine lines 688–690 | Yes | Yes (borrow) | source-verified |
| Habituation / expiry | `controlEfficacy` decays by `habituationPerDay` and returns 0 after `persistenceDays`; expired controls drop out of the active-count and suppression sets | `wildlife.ts#controlEfficacy` lines 272–291; install lines 675–677; `wildlifeDamageRemainingForSpecies` lines 416–427 | N/A (state transition, not a rejection) | Yes (reinstall after expiry) | source-verified |
| Duplicate control | `DUPLICATE_CONTROL` before any ledger post | `wildlife.ts#installWildlifeControl` lines 675–680 | Yes | Yes (choose another control or wait for expiry) | source-verified |
| Below-threshold purchase (extra) | `BELOW_ECONOMIC_THRESHOLD` before cash moves | `wildlife.ts#installWildlifeControl` lines 703–705; tool default line 160 | Yes | Yes (advisoryOnly for research, or wait for higher pressure) | source-verified |
| Unknown field / control | `UNKNOWN_FIELD` / `UNKNOWN_PRODUCT` | tool lines 41–43, 151–153; engine lines 672–674 | Yes | Yes (correct id) | source-verified |

## Complete trace

- **Public tool/action:** `scout_wildlife`, `install_wildlife_control`, `get_wildlife_status`.
- **Exact schema:** as stages 2/5/6. No required-argument alternatives for these tools, so missing ids reach the handler and return specific codes rather than a generic validation error.
- **Registration and availability predicate:** single registration per tool; no domain/cash/certification gate hides them — refusals are handler-level and specific.
- **Handler:** `tools/registry/wildlife.ts#wildlifeToolEntries` handlers for all three; engine helpers in `wildlife.ts` for each predicate.
- **Engine mutation:** every refusal path returns the original `state` unchanged (tool returns `{state, code, ...}`; engine returns `{ok:false, code}` before any `postLedgerEntry`). Source-verified by reading the code order; not runtime-probed.
- **Scheduler/Night caller:** none for rejections; habituation is evaluated on read/damage/tick via `controlEfficacy(clock)`.
- **Persisted state and invariants:** no partial record on refusal; `accountBalanceCents(ledger,'cash')` recomputes cash after the single balanced posting, so no double-post.
- **Observation/alert:** refusals carry `enablingTool` where an enabling step exists (`plant_field`, `borrow_operating_line`); `wildlifeAlerts` uses `install_wildlife_control` when no active control and `scout_wildlife` otherwise.
- **Ledger/NAV settlement:** no posting on any refusal; accepted purchases post once (stage 5).
- **Exact source symbol:** `src/farmbench/engine/wildlife.ts#installWildlifeControl`, `#recordWildlifeObservation`, `#controlEfficacy`, `#freshWildlifeObservation`, `#observedWildlifePressureStatus`, `#wildlifeExposureDaysForSpecies`; `src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries`.

## Findings

- **CRW-01 (High)** — stale hidden-pressure fallback is a trust-boundary break even though it is non-destructive. **CRW-05 (Low)** — ignored `enforcePayback` alias is materially misleading. **CRW-06 (Low)** — zero-pressure scout on a seamed field has no season disclosure. See `findings-and-fixes.md`.
