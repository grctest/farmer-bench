# Findings and fixes

All findings are **source-verified**; no runtime probe was run.

## F112-01 - Medium - `respond_to_complaint` restores standing from a caller-chosen complaint kind

- **Where:** `src/farmbench/tools/registry/community.ts:1769-1777` (`kind`
  resolution) and `:1811` (`debit = |complaintStandingDelta(kind)|`).
- **What:** the restored standing and the mitigation price are derived from the
  caller's `kind` argument when it is a valid kind, before the notice code is
  consulted. A caller can answer an odour notice while declaring `drift` and
  receive the drift band's restoration. The notice's own persisted cause is not
  authoritative.
- **Fix:** derive `kind` only from `notice.code` / persisted neighbour or
  complaint state, echo any caller `kind` in `ignoredArgs`, and price the
  mitigation from the same derived debit. Exact symbol:
  `respond_to_complaint`.
- **Positive regression:** an odour complaint notice answered with
  `kind: 'drift'` restores exactly the odour debit and reports
  `ignoredArgs.kind = 'drift'`.
- **Negative regression:** a notice whose code matches no kind still falls back
  deterministically and consumes the notice once; a replay finds
  `UNKNOWN_NOTICE`.

## F112-02 - Low - Complaints are a counter, not durable per-complaint records

- **Where:** `src/farmbench/engine/community.ts#recordNeighbourComplaint:669-677`
  (increments `complaints`); `src/farmbench/tools/registry/community.ts:1610-1658`
  (`file_complaint` emits no notice or id).
- **What:** only the spray-drift path persists a unique complaint id
  (`NOTICE-SPRAY-DRIFT-<order>-<neighbour>`). Farm-filed and Night-filed
  complaints leave an integer counter and a standing delta with no addressable
  record, so an agent cannot enumerate or answer its own filed complaints, and
  replay safety relies on callers rather than a persisted key.
- **Fix:** append a bounded `ComplaintRecord {id, neighbourId, kind, magnitude,
  day, yearIndex, source}` to persisted community state in
  `recordNeighbourComplaint`, and let `respond_to_complaint` resolve that record
  id.
- **Positive regression:** filing two complaints appends two records with
  distinct ids and the counter equals the record count.
- **Negative regression:** a replayed filing with the same source key does not
  append a second record or debit standing twice.

## F112-03 - Low - Drift risk ignores the spray buffer distance

- **Where:** `src/farmbench/engine/community.ts#driftComplaintRisk:789-827`
  (inputs: neighbours, wind, sprayed crop only).
- **What:** the published `sprayDriftDecision` risk is identical whether the
  agent leaves an adequate buffer or none; buffer adequacy is enforced only by
  the separate label gate (`application-constraints#bufferMet`). The strategy's
  "mitigated drift" recovery is therefore not reflected in the risk readout the
  agent uses to plan.
- **Fix:** thread the field buffer distance into `driftComplaintRisk` (or
  document explicitly in the tool description that buffer compliance is a
  label-gate input, not a risk input). Exact symbols: `driftComplaintRisk`,
  `get_drift_risk`.
- **Positive regression:** a larger compliant buffer lowers the reported risk.
- **Negative regression:** with no neighbours the risk stays 0; unknown wind
  direction still uses 0.5 alignment.

## Resolved since the prior audit

- **NSC-01** - `deliver_to_coop` now passes the persisted lot and seed to
  `neighbourSaleBlock` (`src/farmbench/tools/registry/community.ts:583-588`).
  Not re-reported as open.
