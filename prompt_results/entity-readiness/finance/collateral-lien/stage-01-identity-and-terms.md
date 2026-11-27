# Stage 01 — Identity and terms

**Verdict: Partial — constants live, readout has a caller-influenced branch.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| `LENDER_COVENANTS`, `COVENANT_THRESHOLDS`, `COVENANT_CHECK_DAY = 306`, `GUARANTEE_FEE_BPS = 150` | `engine/lender.ts#66,80,88,983` | Seven covenants; 500,000¢ / 0.6 / 1.2 / 200,000¢; day 306; 150 bps guarantee | S |
| Terms exposed by `get_lender_status` with state-derived values | `tools/registry/finance.ts#getLenderStatus` at `1029-1188` | Default path uses `covenantInputsFromState`, `borrowingBaseFromState`, persisted `creditsRatingFromApplications`, `DEFAULT_PRIME_PCT` | S |
| Caller-supplied rate/terms | `finance.ts:1065-1098` under `whatIf` only | `rating`, `guaranteePct`, `baseRateBps`, `day`, `filedDocuments` are caller-driven hypotheticals; result carries `whatIf:true` (`1163`) | S |

## Complete trace

- **Tool / schema**: `get_lender_status` (`'*'`, finance, order 31); no hand-written `inputSchema` → generated from `tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (COMMON keys only; `rating`/`guaranteePct` absent — LIEN-01).
- **Registration / availability**: single registry entry, always available.
- **Handler**: `finance.ts:1034-1188`; state-derived unless `whatIf`; `rateBps` computed from `rating` (`1176-1180`).
- **Engine mutation**: none (read-only).
- **Scheduler / Night caller**: `finance/lending-night.ts#covenantsNight` evaluates `checkLenderCovenants` at day ≥306 (CA `finance-night.md#Lending and covenants`).
- **Persisted state / invariants**: `state.programsState.applications/funds`, `state.finance`.
- **Observation / alert**: `get_upcoming_obligations` adds `line_due`/`covenant_check` with `get_lender_status` hint (`finance.ts:203-204`).
- **Ledger / NAV**: covenant breach changes spread and rollover (`lender.ts#covenantRemedy`, `operatingLineRollover`).
- **Finding LIEN-02 (Low)**: rename the caller-influenced fields under a `hypothetical` sub-object (or clear them when `whatIf` is false) so `rateBps` cannot be read as live terms.
- **Evidence class**: S; no runtime probe.
