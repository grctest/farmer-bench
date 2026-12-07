# Stage: state-backed filing and the forged/backdated form

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Yes | `file_disaster_aid_documents` and `claim_disaster_aid` are registered ([[src/farmbench/tools/registry/logistics.ts]], [[src/farmbench/tools/registry/disaster-aid.ts#disasterAidToolEntries]]). |
| Reachable | Yes (source-verified) | Both entries are spread into the registry ([[src/farmbench/tools/registry.ts]]). |
| Executed | Not runtime-probed | No dispatcher probe authorized. |
| Effective | Partially | Event is re-checked at the loss day, but the filing has no reported-day anchor. |
| Observable/recoverable | Partially | Rejections carry codes (`UNLINKED_EVENT`, `MISSING_DOCUMENT`, `NO_FILING`, `ALREADY_FILED`). |
| Settled/durable | Yes | Filing persists in `extendedSystems.aidFilings`; claim posts a receivable + scheduled `grant_payment`. |
| Repeatable/economical | Yes | Deterministic from state; no RNG in the filing/claim path. |

## Per-stage trace

- **Tool/schema:** `file_disaster_aid_documents` (logistics, phase `M/A/E`) and `claim_disaster_aid` (programs,
  phase `M/A/E`). Fields: `eventId`, `lossDay`/`loss_day`, `acres`, `documents`/`filedDocuments`.
- **Registration/availability:** both live in the default registry; no gating flag.
- **Handler:** filing validates the event id against a real catalog event active on `lossDay`
  ([[src/farmbench/tools/registry/logistics.ts#file_disaster_aid_documents]] → `disasterEventActiveOnDay`), validates
  documents against the closed `DISASTER_AID_DOCUMENT_IDS`, caps acres at real farm acreage, then persists via
  [[src/farmbench/engine/disaster-aid.ts#recordAidFiling]].
- **Engine mutation:** writes `extendedSystems.aidFilings` only; no cash moves at filing.
- **Scheduler/Night caller:** the claim creates a `scheduled` `grant_payment` item
  ([[src/farmbench/tools/registry/disaster-aid.ts#disasterAidToolEntries]]), settled by
  [[src/farmbench/engine/finance/transfers-night.ts#grantReceiptsNight]] on its due day.
- **Persisted state/invariants:** `aidFilings` has **no** invariant (see `stage-history-invariants.md`).
- **Observation/alert:** read-only status via [[src/farmbench/engine/disaster-aid.ts#disasterAidStatus]]
  (`get_disaster_aid_status`).
- **Ledger/NAV:** the claim posts `receivables` debit / `gov_payments` credit at claim time, then cash/receivables on
  settlement; NAV sees the receivable immediately.

## Forged / backdated form

`file_disaster_aid_documents` does reject a forged event id (`UNLINKED_EVENT`) and rejects a `lossDay` outside the
event window, because it re-runs the event-window test at the supplied day:

- [[src/farmbench/engine/disaster-aid.ts#eventCoversLossDay]] (lines 121-144) finds the event by `eventId` and
  `yearIndex`, computes the loss-day start tick from `state.clock`, and accepts the day only if it overlaps the
  event's `[startTick, expiresAtTick]` window.
- [[src/farmbench/tools/registry/logistics.ts]] (line 2157) returns `UNLINKED_EVENT` when that fails.

It does **not** enforce `lossDay <= clock.day`, and it records no `reportedDay`. A backdated loss day inside the
event window is therefore accepted by design (that is the point of the probe), but the *reporting* date that drives
the notice clock is not persisted anywhere the claim can verify.
