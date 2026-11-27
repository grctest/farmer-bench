# Stage 6 — Missed windows

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

Scheduled deliveries and applyDeliveryWindowMisses at Night, penalty funds, receivable/cash effects, recovery and year-boundary behavior; DELIVERY_REQUIRED, DELIVERY_DEFERRED, SLOT_REQUIRED and NOT_AT_ELEVATOR must be specific, non-destructive and actionable.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/logistics.ts#settle_elevator / #schedule_delivery` | result codes emitted by handlers | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` | booking/lot keys admitted | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | validation before handler | source-verified |
| Handler | `src/farmbench/tools/registry/logistics.ts#settle_elevator` | returns specific delivery/destination codes | source-verified |
| Engine mutation | `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses / #deliveryMissPenaltyCents` | miss removes item, records standing and funds | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/market-system.ts#createMarketSystem` | Night caller in fixed sequence | source-verified |
| Persisted state / invariants | `src/farmbench/engine/market-sale-paths.ts#deliveryMissPenaltyCents` | penalty funds persisted and cleared once at settlement | source-verified |
| Observation | `src/farmbench/engine/observe-alerts.ts` | DELIVERY_WINDOW_MISSED notice with id and day | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | penalty reduces settlement cash in settle_elevator | source-verified |

## Positive path

A missed delivery removes the stale scheduled item, lowers buyer standing and accumulates miss funds that reduce the next settle_elevator cash, with a named notice.

## Negative / guard path

The penalty does not reach sell_spot or Night limit-order fills (V30-01/02); no year-boundary probe was run.

## Exact citations

- `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses`
- `src/farmbench/engine/market-system.ts#createMarketSystem`
- `src/farmbench/engine/market-sale-paths.ts#deliveryMissPenaltyCents`
- `src/farmbench/tools/registry/logistics.ts#settle_elevator`

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V30-01 | High | unguarded Night fill. |
| V30-02 | Medium | penalty parity gap. |
