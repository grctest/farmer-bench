# Stage 2 — Discovery and interaction (Reachable gate)

## Scope

An agent on a 365-day season must be able to discover `neighbour-creek` through public tools and
initiate the documented interaction for a water-body neighbour (drift-risk check, filed complaint,
complaint mitigation) without hidden state or caller-forged values.

## Discovery paths (all `source-verified`)

| Tool | Phase | Key read path | What it shows about `neighbour-creek` |
|---|---|---|---|
| `get_community` (`community.ts:497`) | `*` | `communityReport(state)` (`community.ts:457-552`) | row with `id`, `name`, `kind: 'water_body'`, `standing`, `pricedStanding`, `band`, `complaints`, `distanceKm: 0.4`, `bearing: 'south'`, `sensitiveCrop: false`, `waterBody: true`, plus `averageStanding`, `band`, `complaintRecords` |
| `get_reputation` (`community.ts:428`) | `*` | `neighbour:` prefix branch (`:443-467`) | with `counterpartyId: 'neighbour:neighbour-creek'`: `score`/`standing`, `termsMultiplier` (via `communityTermsMultiplier`), `band`, `complaints`, `kind`, `counterpartyKind: 'ineligible'`, `source: 'community'` |
| `get_reputation` (no args) | `*` | `reputationReport(state)` + `communityReport(state)` | graph row `neighbour:neighbour-creek` and neighbour rows |
| `get_drift_risk` (`community.ts:1950`) | `*` | `driftComplaintRisk`, `communityReport`, `waterSetbackGate` | `neighbours` (full report), `cropNeighbours`, top-level `driftComplaintRisk`, `sprayDriftDecision`, `waterSetback`, `enablingTool: 'spray_field'` |
| `buildObservation` (`observe.ts:5578`) | every round | `projectExternalities` (`observe-views.ts:3108-3140`) | `externalities.neighbours[]` (id, name, kind, distanceKm, bearing, sensitiveCrop, standing, lastInteractionDay) and `externalities.community` (`communityObservationBlock`: averageStanding, band, complaintChain, standingLedger incl. distanceKm) |
| `get_standing` (`registry/observe.ts`) | `*` | `reputationReport` + `communityReport` | full community report |

## Interaction paths (`source-verified`)

1. **Drift exposure (automatic at spray settlement).** `applySprayDriftComplaints`
   (`crop-interventions.ts:412-532`) iterates `state.neighbours`, filters with `neighbourIsDriftExposed`
   (`community.ts:895-913`: water_body within `DRIFT_ADJACENT_FARM_MAX_DISTANCE_KM = 1.5` → exposed),
   builds geometry with `sprayDriftGeometryForField` (`crop-interventions.ts:303-340`, using
   `nearestSensitiveNeighbour` → `neighbour-creek` at 0.4 km south), and — when the seeded roll fires —
   calls `recordDriftComplaint` (`community.ts:1073`) and emits
   `NOTICE-SPRAY-DRIFT-<order>-neighbour-creek` (code `SPRAY_DRIFT_COMPLAINT`, `neighbourId`),
   mirrored to the observation with enabling tool `respond_to_complaint` (`observe-alerts.ts:5701`).
   Live caller: `crop-operations.ts:1298` (Night spray settlement).
2. **Pre-spray read.** `get_drift_risk` returns the continuous risk and `sprayDriftDecision`
   (`community.ts:1043`, tolerance 0.25). `spray_field` refuses with `PRECONDITION_FAILED` and
   `enablingTool: 'get_drift_risk'` when the decision is HOLD (`registry/field-work.ts:370-395`).
3. **Agent-filed complaint.** `file_complaint` (`community.ts:1662-1725`) resolves `findNeighbour`,
   rejects `UNKNOWN_NEIGHBOUR` or invalid `kind`, clamps `magnitude`, computes
   `complaintStandingDelta(kind, magnitude)` (drift band 0.5 → debit 3..9 points) and calls
   `recordNeighbourComplaint` with a deterministic `recordKey` so a replay is a no-op (`replayed: true`).
4. **Mitigation.** `respond_to_complaint` (`community.ts:1816-1935`) resolves a complaint record or
   complaint notice, enforces `NEIGHBOUR_MISMATCH`, debits `max(100, |delta|*100)` cents to `repairs`,
   and restores `min(12, debit)` standing through `mirrorNeighbourStanding`.
5. **Not a trade partner (by design).** `trade_with_neighbour` rejects `kind: 'water_body'` with
   `INVALID_COUNTERPARTY` (`validKinds: ['farm','beekeeper']`, `enablingTool: 'get_community'`);
   `donate` likewise rejects via `DONATION_COUNTERPARTY_KINDS = ['food_bank','town']`. This is a
   correct state-derived boundary, not a gap.

## Reachability checks

- No `available` predicate, no `prerequisite` domain, no capacity/cash precondition on the read tools.
- Complaint/response tools need only a neighbour record (present at opening) and cash for mitigation.
- Phase locks: read tools run in every phase; mutation tools (`trade_with_neighbour`,
  `file_complaint`, `respond_to_complaint`) run `M/A/E`, which is the documented window.
- Drift complaints require a completed spray order in a season, not caller-forged state.

## Gate result

**Reachable — pass.** The water body is discoverable through four public read paths and the
documented interaction (drift exposure → complaint → mitigation) is reachable through public tools.
