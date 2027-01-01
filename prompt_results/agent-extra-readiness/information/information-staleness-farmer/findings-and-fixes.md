# Findings and fixes

Severity-ranked findings for the information-staleness lens, re-derived on 2026-12-28 with fixed-seed (`seed: '1'`) dispatcher probes.

## F1 — High: a refreshed imagery reading does not clear its stale alert, and old orders alert forever

- **Where:** `src/farmbench/engine/imagery.ts#imageryAlerts` (line 364) scans **all** retained `orders`; `src/farmbench/engine/imagery.ts#orderImagery` (line 142) appends rather than replacing/superseding; both `src/farmbench/engine/observe-views.ts:7618` and `src/farmbench/tools/registry/imagery.ts#get_imagery_status` consume it.
- **Live-caller chain:** `order_imagery` → `orderImagery` appends `IMG-...-16-2`; `get_imagery_status` / `buildObservation` → `imageryAlerts` maps every order and emits `imagery:IMG-...-1-1` (daysToExpiry -1) alongside the fresh order.
- **Seed-1 probe:** after ordering `satellite_ndvi` on day 1 and re-ordering `drone_thermal` on day 16, `get_imagery_status` returned `orders: [IMG-F-001-0-1-1 (fresh:false, -1), IMG-F-001-0-16-2 (fresh:true, 7)]` and `alerts: [imagery:IMG-F-001-0-1-1 stale]`. `get_observation().alerts` also retained it.
- **Consequence for an agent:** it follows the named enabling tool `order_imagery`, pays 180,000 cents, and the alert condition it was told to resolve is still present. An agent that trusts alert count as a completion signal will be misled.
- **Fix (minimal):**
  1. In `imageryAlerts`, alert only for the latest order per `fieldId` (choose the max `orderedYearIndex * 365 + orderedDay`, reusing the `imageryObservation` reduction) and emit stale alerts only for that latest order; or
  2. When `orderImagery` stores a new reading for a field, retire/supersede older orders for that field (mark `supersededBy` in `ImageryOrder` and skip superseded orders in `imageryAlerts`), and update `get_imagery_status` to keep the full history.
  Option 1 is the smallest change and matches the field-observation semantics already used in `observe-views.ts#imageryObservation`.

## F2 — High: `MAX_IMAGERY_ORDERS = 12` blocks season-long refresh (cap hit mid-year, no discard tool)

- **Where:** `src/farmbench/engine/imagery.ts#MAX_IMAGERY_ORDERS` (line 52); refusal branch in `orderImagery` (line 142); `src/farmbench/tools/registry/imagery.ts#order_imagery`.
- **Live-caller chain:** every refresh appends to `state.extendedSystems.imagery.orders`; the 13th order in one season returns `RECORD_CAP_EXCEEDED`. No tool removes or retires an order.
- **Seed-1 probe (cash set to 100,000,000 cents):** orders #1–#12 `OK`; order #13 `RECORD_CAP_EXCEEDED {"fieldId":"F-001","productId":"satellite_ndvi"}`; 12 orders retained. Arithmetic: a 14-day satellite revisit needs `ceil(365/14) = 27` refreshes for a 365-day year, so the cap is reached around day 168.
- **Fix:** either retain one live order per field plus a bounded history that evicts superseded entries (e.g. keep latest + 5 oldest), or raise/ scope the cap to active (non-superseded) orders and evict superseded orders on `orderImagery`. Add a `discard_imagery`/`prune` action only if history is required; the minimal fix is to remove superseded orders (tie to F1).

## F3 — Medium: stale imagery prescription refusal drops the enabling tool and reason

- **Where:** `src/farmbench/engine/imagery.ts#applyImageryPrescription` returns `{ ok:false, code:'PRECONDITION_FAILED', data:{ reason:'imagery reading has expired; re-order before prescribing', enablingTool:'order_imagery' } }`; `src/farmbench/tools/registry/imagery.ts` failure branch (lines 66–68) returns `data: { orderId }` only.
- **Seed-1 probe:** `apply_imagery_prescription` on day 16 returned `PRECONDITION_FAILED {"orderId":"IMG-F-001-0-1-1"}` — no `enablingTool`, no `reason`.
- **Fix:** forward the engine data in the failure branch:
  `return result.ok ? ... : { state, code: result.code, data: { orderId, ...(result.data ?? {}) } };`
  (keep `orderId` for compatibility), mirroring how other registry wrappers forward `enablingTool`.

## F4 — Medium: expired advice produces duplicate/triple observation alerts

- **Where:** `src/farmbench/engine/info-state.ts#adviceAlerts` filter has no lower bound (`expiry - now <= ADVICE_FRESHNESS_WARNING_DAYS`, line 289); `src/farmbench/engine/observe-alerts.ts:3450-3492` separately emits `advice:stale:<id>` and maps `adviceAlerts` into `advice:<id>:expiry`; delivered signals add `advice:stale_signal:<ref>`.
- **Live-caller chain:** `buildObservation` → `observe-alerts.ts` advice block → `adviceAlerts`; released unit test `tests/unit/engine/enh-w43-observation-visibility.test.ts > an already-expired read appears once as the stale alert, not as pre-expiry` fails (received `advice:AR-2:expiry` in addition to `advice:stale:AR-2`).
- **Seed-1 probe:** day 13 `get_observation().alerts` contained `advice:<id>:expiry` (severity high, daysToExpiry -9), `advice:stale:<id>` (medium), and `advice:stale_signal:<ref>` (medium) for a single expired advice read.
- **Fix:** make `adviceAlerts` only return pre-expiry alerts (`0 <= daysToExpiry <= ADVICE_FRESHNESS_WARNING_DAYS`), and let `observe-alerts.ts` keep the single `advice:stale:<id>` entry for expired reads; alternatively remove the separate computed stale alert and let `adviceAlerts` own both ranges, ensuring ids are unique. Re-run the failing `enh-w43` test.

## F5 — Low: `buildObservation` can throw on an unknown retained advice `sourceId`

- **Where:** `src/farmbench/engine/observe.ts:5810` calls `adviceQuestionFit(read.sourceId, read.topic)` inside `info.adviceReads` projection; `src/farmbench/engine/info-network.ts#adviceQuestionFit` → `adviceSource` throws `RangeError('unknown advice source: ...')`.
- **Evidence:** running `tests/unit/engine/enh-w43-observation-visibility.test.ts` produced `RangeError: unknown advice source: extension` at `observe.ts:5810` from a fixture read, aborting the whole `buildObservation` call.
- **Fix:** make `adviceSource` return `undefined` and `adviceQuestionFit` return `'unknown'` for unrecognised ids, or validate retained read sourceIds in `assertStateInvariants` so a legacy/save read cannot crash observation.

## F6 — Low: `get_field_status` omits the imagery freshness block

- **Where:** `src/farmbench/tools/registry/observability.ts#get_field_status` (no `imagery` field in the row); `observe-views.ts#imageryObservation` only feeds `get_observation().fields[]`.
- **Evidence:** seed-1 probe: `get_field_status {fieldId:'F-001'}` returned rows without `imagery`, while `get_observation().fields[0].imagery` had the full dated reading and `enablingTool`.
- **Fix:** if field status is expected to be the primary field read, project the same `imageryObservation` block into each `get_field_status` row (or document `get_observation()` as the imagery read path).

## Test-fixture note

`tests/unit/engine/imagery.test.ts > prescription refuses unzoned fields and stale readings` fails because `buildStartingState` under `realism_v1` now attaches opening strip zones to every field (`scenario.ts#buildOpeningStripZonesForField`), so the "unzoned" fixture is actually zoned and the prescription succeeds. Either strip `managementZones`/`zones` in the test fixture or assert the zoned path; the stale-read rejection half remains valid (verified on seed 1 day 16).

## Summary table

| ID | Severity | Finding | Seed-1 probe |
|---|---|---|---|
| F1 | High | Stale imagery alert never clears after refresh | day 16 reorder leaves alert |
| F2 | High | 12-order cap blocks 365-day refresh; no prune | order #13 RECORD_CAP_EXCEEDED |
| F3 | Medium | Stale prescription refusal drops enablingTool/reason | PRECONDITION_FAILED {orderId} |
| F4 | Medium | Expired advice emits duplicate observation alerts | 3 alerts for 1 expired read; test fails |
| F5 | Low | Unknown advice sourceId throws in buildObservation | enh-w43 RangeError |
| F6 | Low | get_field_status has no imagery block | fields[0].imagery undefined |

## Implementation status (2026-12-30)

All six findings plus the stale test-fixture note are implemented and verified.

| ID | Severity | Status | Files / symbols changed | Verification |
|---|---|---|---|---|
| F1 | High | Implemented and verified | `src/farmbench/engine/imagery.ts#imageryAlerts` (alerts now driven by the latest order per field); `src/farmbench/engine/observe-views.ts#imageryObservation` (same-day tie-break now prefers the latest appended reading) | `tests/unit/engine/imagery.test.ts > refreshing a field retires its stale imagery alert`; seed-1 probe `/tmp/probe-staleness-fixed.ts`: day-16 re-order made `get_imagery_status.alerts = []` and `get_observation().alerts` contain no `imagery:` alert while both orders stayed retained |
| F2 | High | Implemented and verified | `src/farmbench/engine/imagery.ts#orderImagery`, new `#pruneImageryOrders` and `#nextImageryOrderSequence`: the cap check runs after superseded readings are evicted oldest-first, and ids stay monotonic so pruning never reuses an id | `tests/unit/engine/imagery.test.ts > a season of refreshes stays inside the retained-order cap` (27 refreshes, all `OK`, retained ≤ 12, `assertStateInvariants` passes); seed-1 probe `/tmp/probe-cap-fixed3.ts`: 14 same-day orders all `OK`, 12 retained, unique ids |
| F3 | Medium | Implemented and verified | `src/farmbench/tools/registry/imagery.ts#apply_imagery_prescription` failure branch now forwards `{ orderId, ...result.data }` | `tests/unit/engine/imagery.test.ts > a stale prescription refusal forwards the enabling tool`; seed-1 probe returned `PRECONDITION_FAILED { orderId, reason, enablingTool: "order_imagery" }` |
| F4 | Medium | Implemented and verified | `src/farmbench/engine/observe-alerts.ts` advice block filters `adviceAlerts` to `daysToExpiry >= 0`, leaving expired reads to the single `advice:stale:<id>` entry; `adviceAlerts` itself still reports expired reads for `get_advice` | `tests/unit/engine/enh-w43-observation-visibility.test.ts > an already-expired read appears once as the stale alert, not as pre-expiry`; seed-1 probe showed one `advice:stale:<id>` item for an expired read |
| F5 | Low | Implemented and verified | `src/farmbench/engine/info-network.ts#adviceQuestionFit` returns `'unknown'` for an uncatalogued source id instead of throwing; `adviceSource` keeps its strict contract for callers that require a real source | `tests/unit/engine/enh-w43-observation-visibility.test.ts > a read expiring inside the warning window is published before it lapses` (fixture uses `sourceId: 'extension'`) |
| F6 | Low | Implemented and verified | `src/farmbench/engine/observe-views.ts#imageryObservation` exported; `src/farmbench/tools/registry/observability.ts#get_field_status` spreads the same block into each field row | `tests/unit/engine/imagery.test.ts > get_field_status publishes the field imagery block`; seed-1 probe showed `fields[0].imagery` with `orderId`, `fresh`, `daysToExpiry`, `enablingTool` |
| Fixture note | — | Implemented and verified | `tests/unit/engine/imagery.test.ts` now strips the opening zones with an `unzoned()` fixture helper before asserting `NO_MANAGEMENT_ZONES`; the stale-reading half is unchanged | `tests/unit/engine/imagery.test.ts > prescription refuses unzoned fields and stale readings` now passes |

### Intentional behavior changes

- `imageryAlerts` reports at most one alert per field (the latest reading). `get_imagery_status` `stale`/`expiringSoon` counts therefore count fields rather than every retained historical order.
- `orderImagery` no longer returns `RECORD_CAP_EXCEEDED` after twelve readings for the same field: superseded readings are evicted oldest-first when the retainer cap is reached, while every field's latest reading is kept. The cap still rejects when more than twelve distinct fields would need simultaneous latest readings.
- `apply_imagery_prescription` failures now include the engine's `enablingTool`/`reason`/`args` (and still include `orderId`).
- `adviceQuestionFit` publishes `'unknown'` instead of throwing for uncatalogued source ids; the observation no longer aborts on legacy/save reads with an unknown source.

### Environment note

While running the seed-1 cap probe, a parallel edit in the shared tree transiently left `src/farmbench/engine/profit-opportunities.ts` failing its module-level `assertOpportunityAvailabilityCoverage()` (missing availability cases for `apply_eqip_preapproval`, `file_acreage_report`, `close_program_documents`, `apply_certification`, `log_certification_record`, `enroll_ecosystem_market_season`, `verify_ecosystem_credits`). That file is outside this report's scope and was not modified by this work; the parallel edit settled and `/tmp/probe-cap-fixed3.ts` then ran cleanly.
