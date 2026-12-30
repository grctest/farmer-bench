# Stage 5 — Reputation consequences, observation, and failure modes

Covers prompt stages 5 (reputation consequences), 6 (observation and alerts) and 7 (failure modes
and recovery).

## 5. Reputation consequences (source-verified)

| Write path | Key written | Later read sees it? |
|---|---|---|
| `recordNeighbourComplaint` (`community.ts:791-848`) | `neighbour:<id>` via `mirrorNeighbourReputation` → `recordCommunityReputation` (`reputation.ts:444`); delta is the **applied** post-clamp delta so row and graph cannot diverge on a clamp | yes — `get_reputation('neighbour:neighbour-creek')` reads `neighbour.standing`; `get_community` reads row |
| `recordDriftComplaint` → `recordNeighbourComplaint` (`community.ts:1073-1105`) | same, from the spray-settlement caller `crop-interventions.ts:497` | yes |
| `file_complaint` (`registry/community.ts:1662-1725`) | `recordNeighbourComplaint` with `recordKey` idempotency | yes |
| `respond_to_complaint` (`registry/community.ts:1816-1935`) | `mirrorNeighbourStanding` → `adjustNeighbourStanding` + `recordCommunityReputation` | yes |
| `coop-system.ts:310,774`, `diversified-enterprises.ts:754`, `finance.ts:231`, `registry/finance.ts:2740` | `adjustNeighbourStanding` only — no reputation mirror | graph `reputationReport()` row can lag the neighbour row for those paths (NC-M4) |

- `get_reputation` with a `neighbour:` prefix returns `neighbour.standing` as `score` and computes
  `termsMultiplier` from `communityTermsMultiplier(neighbour.standing)` — a later interaction (spray
  pricing, NAV, drift risk) reads the same persisted field.
- Committed pins (not executed this run): `tests/unit/engine/enh-slice-17b.test.ts:61-104` asserts
  one complaint moves row and graph by the same delta and that an unknown neighbour changes neither;
  `tests/unit/workerfixes-community.test.ts:175-196` pins `neighbour-creek` mirror + clamping.

## 6. Observation and alerts (source-verified)

| Surface | What it exposes | Gap |
|---|---|---|
| `get_community` | full neighbour row: `standing`, `pricedStanding`, `band`, `complaints` (count), `distanceKm`, `bearing`, `waterBody` | none |
| `get_reputation('neighbour:neighbour-creek')` | `standing`/`score`, `band`, `termsMultiplier`, `complaints`, `kind` | none |
| `get_drift_risk` | `driftComplaintRisk`, `sprayDriftDecision`, `waterSetback` (`neighbourId`, `distanceM`, `requiredM`, `violation`, `code`, `enablingTool`), `neighbours`, `enablingTool: 'spray_field'` | `enablingTool` on a violation is `spray_field` (the action that causes it) rather than `get_drift_risk`/`set_field_setbacks` (NC-M5) |
| `buildObservation` (`observe.ts:5578`) → `projectExternalities` (`observe-views.ts:3116-3140`) | `externalities.neighbours[]` with `id`, `name`, `kind`, `distanceKm`, `bearing`, `sensitiveCrop`, `standing`, `lastInteractionDay` | **no `waterBody` boolean** on the observation neighbour row (present in `communityReport`) — an agent cannot tell from the observation which neighbour is the water body without calling `get_community` (NC-M5) |
| `externalities.community` (`communityObservationBlock`, `community.ts:1520-1606`) | `averageStanding`, `band`, `complaintChain` (id, code, kind, neighbourId, day, yearIndex, standingDelta), `standingLedger` (per-neighbour `standing`, `pricedStanding`, `band`, `distanceKm`) | none |
| Complaint alerts | `communityComplaintAlerts` (`community.ts:1830-1853`) rewrites a complaint notice into `{enablingTool: 'respond_to_complaint'}`; `observe-alerts.ts:5701` maps `SPRAY_DRIFT_COMPLAINT → respond_to_complaint` | none for drift |
| Water-setback alerts | none — no observation alert or deadline references `waterSetbackGate` | hidden until `get_drift_risk` is called |

## 7. Failure modes and recovery (source-verified)

| Case | Behaviour | Specific / non-destructive / recoverable? |
|---|---|---|
| Missing counterparty key | `trade_with_neighbour`/`file_complaint`/`respond_to_complaint` → `UNKNOWN_NEIGHBOUR {neighbourId}`; `get_reputation('neighbour:unknown')` → default neutral 50 with no error | rejection specific and non-destructive; **but** the bare-id read silently fabricates 50 → `NC-M3` |
| Bare neighbour id | `get_reputation({counterpartyId:'neighbour-creek'})` → `getCounterpartyReputation` misses `neighbour-creek` (keys are `neighbour:<id>`) → neutral 50/`neutral` even after the row moved | misleading; `NC-M3` |
| Out-of-range standing | `adjustNeighbourStanding` clamps to 0..100; `adjustReputation` clamps; `assertCommunity` throws on a persisted standing outside 0..100 or non-integer | non-destructive (clamped before persist); invariant is the backstop |
| Caller-forged band | no tool takes `standing`/`band`/`score`; `file_complaint.magnitude` clamps 0.5..1.5 and is converted through the event band; `get_drift_risk` wind/distance args echoed in `ignoredArgs` | rejected/clamped; no forgery path |
| Blocked sale on low standing | no standing-based sale gate exists for a water body: `trade_with_neighbour` and `donate` refuse `kind: 'water_body'` by kind (`INVALID_COUNTERPARTY`, `validKinds`, `enablingTool: 'get_community'`) regardless of standing | specific and recoverable; standing is not an access key for water_body |
| Missed lease notice | not applicable to `neighbour-creek` (no lease relationship; lease path binds `landlordId`) | out of scope for this entity |
| Replayed complaint | `file_complaint` deterministic `recordKey` → `replayed: true`, `appliedStandingDelta: 0`; `recordNeighbourComplaint` returns state unchanged for a duplicate record id | idempotent |
| Replayed drift complaint | `NOTICE-SPRAY-DRIFT-<order>-<neighbour>` id prevents a second filing (`crop-interventions.ts:493-495`) | idempotent |
| Mitigation by unknown notice | `respond_to_complaint` → `UNKNOWN_NOTICE {complaintId}`; mismatched neighbour → `NEIGHBOUR_MISMATCH`; short cash → `INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'` | specific and non-destructive |

## Gate result

**Observable and recoverable — partial.** Standing, band, distance and bearing are disclosed on
the status and observation paths and the drift complaint names `respond_to_complaint`;
`get_reputation` for the bare neighbour id fabricates a neutral score (NC-M3) and the observation
neighbour rows omit the `waterBody` flag (NC-M5).
