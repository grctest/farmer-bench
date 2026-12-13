# Stages 1-3: risk, complaint, sale block

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime not re-probed. Evidence: source-verified.

## Stage 1 - Risk

- `driftComplaintRisk` (`src/farmbench/engine/community.ts:789`) derives risk from
  neighbour geometry (kind, distance, bearing, sensitive crop, water body), wind speed and
  direction, and sprayed crop - a caller flag cannot set it.
- Exposure scope: `neighbourIsDriftExposed` (`community.ts:718`) uses
  `neighbourWithinDriftDistance` (`community.ts:701`, new helper) with per-kind distance
  caps (`DRIFT_KIND_MAX_DISTANCE_KM`, 1.5 km farm/beekeeper/water body, 3 km town/co-op/
  food bank) and crop match for adjacent farms.
- Unknown wind direction is half-weighted (`UNKNOWN_WIND_ALIGNMENT = 0.5`,
  `community.ts:786`) rather than treated as downwind.
- Enforcement: `spray_field` computes `sprayDriftDecision` with
  `SPRAY_DRIFT_RISK_TOLERANCE = 0.25` (`community.ts:830`) from the day's seeded weather
  (`src/farmbench/tools/registry/field-work.ts:388-415`) and returns
  `PRECONDITION_FAILED` with risk, tolerance and `enablingTool: get_drift_risk` before any
  chemical is consumed. Caller cannot waive it.
- Water setback: `waterSetbackGate` (`community.ts:742`) compares the field's
  `distanceToWaterM` (or the water neighbour distance) with
  `WATER_SETBACK_MIN_DISTANCE_M = 30` and returns `WATER_SETBACK_VIOLATION`. It is a readout
  in `get_community` (`src/farmbench/tools/registry/community.ts:1883`); its
  `enablingTool: 'spray_field'` on violation names the blocked action rather than a
  remediation (NEI-NEW-02).

## Stage 2 - Complaint

- `recordNeighbourComplaint` (`community.ts:650`): computes a bounded standing delta from
  complaint kind/magnitude (`complaintStandingDelta`), clamps standing
  (`COMMUNITY_MIN..MAX`), stamps the interaction day, mirrors the applied delta into the
  reputation graph (`mirrorNeighbourReputation`, `community.ts:633`) and increments the
  complaint counter once.
- One persisted chain: `recordDriftComplaintAtMagnitude` (`community.ts:907`) derives
  magnitude, persists the standing debit and returns the buyer-terms multiplier from the
  post-complaint standing; the persisted debit equals the returned delta.
- Ids are unique: notices use `uniqueNoticeId`, and callers derive ids from state
  (e.g. `NOTICE-STANDSTILL-<herd>-<year>-<day>`).

## Stage 3 - Sale block

- `neighbourSaleBlock` (`community.ts:388`) is the shared gate for neighbour trades, co-op
  delivery and donation. It checks the persisted lot's shared outlet block (hold, residue,
  grade, traceability), graded-lot expiry, and finished-good withdrawal; honey keeps its
  apiary withdrawal + chain-audit gate.
- Co-op delivery now passes the resolved lot and the run seed
  (`src/farmbench/tools/registry/community.ts:576-581`), closing the previously reported
  NSC-01 (a held/residue-failed lot can no longer bypass the gate by product id).
- Neighbour sell passes the resolved lot (`community.ts:977-982`).
- Block codes are specific (`NeighbourSaleBlockCode`) and each returns an `enablingTool`
  (`community.ts:373-462`).

Parity gap: for `honey_extracted` the function returns before the lot-level block, so a
held or expired honey lot is screened only by the apiary/traceability branch (NEI-NEW-01).
