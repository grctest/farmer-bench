# Stage 1 — Orientation

Question: before a move or a sale, can a compliant mover see premises IDs,
movement history, certificates, paging cursors and active standstill clocks
through the public read surface, without hidden state?

## Stage verdict

**Partially functional (source-verified)** — every read is exposed and
reachable, and the observation carries the arrival standstill clock, but the
dedicated standstill read reports the arrival standstill as inactive (MC-4) and
`get_livestock_movements` cannot be filtered to one herd through its schema
(MC-7). No runtime probe was run.

## Gate matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes — `get_observation`, `get_herd_status`, `get_livestock_movements`, `manage_livestock action=standstill_status`, `get_chain_audit` are each registered once | `foundation.ts:1428`; `livestock.ts:131`; `registry.ts:944` (unique-name assertion) |
| Reachable | yes — all four foundation reads are phase `*` with no availability predicate; `manage_livestock` is `M/A/E` and needs `state.livestock.length > 0` | `foundation.ts:1435`; `livestock.ts:137-138` |
| Executed | yes — handlers read persisted state; `get_livestock_movements` returns one page plus page-local certificates and `nextCursor` | `foundation.ts:1221-1255`; `livestock-movements.ts:413` |
| Effective | partial — premises ID, movement count, certificates and the herd `standstill` object are published, but the arrival clock is only present on the observation path | `observe-alerts.ts:4999,5376`; `foundation.ts:508` |
| Observable & recoverable | partial — observation herd alerts name `get_livestock_movements`; refusal payloads name the enabling tool; `standstillStatus` misreports the arrival block (MC-4) | `observe-alerts.ts:3646-3656`; `livestock-sale-gate.ts:127-148` |
| Settled & durable | n/a — read-only stage | — |
| Repeatable | yes — paging cursor and total are state-derived (`movementPage` clamps limit 1..200) | `livestock-movements.ts:413-436` |

## Traces

### `get_observation` (`*`)

| Field | Value |
|---|---|
| Handler | `buildObservation` (`observe.ts:5509`) |
| Herd movement view | latest movement + `certificateId` + `hasCertificate` (`observe-views.ts:6633-6660`); `standstill: {daysRemaining, quarantined}` from `herdDecisionProjection` (`observe-alerts.ts:5376`), where `daysRemaining` is the arrival clock |
| Alerts | `biosecurity:standstill:<herdId>` (severity `high`, enabling `get_livestock_movements`) when `arrivalStandstill` blocks (`observe-alerts.ts:3646-3656`) |
| Observation | `herds[].standstill.daysRemaining` is the only channel that reports the 6-day arrival clock; `standstillStatus` does not |
| Evidence class | source-verified |

### `get_herd_status` (`*`, domain `livestock`)

| Field | Value |
|---|---|
| Handler | `herdStatus` (`foundation.ts:315`) invoked at `foundation.ts:1161` |
| Movement fields | `premisesId`, `movements` (count), `certifications` (all cert ids), `standstill: standstillStatus(herd)` (`foundation.ts:497-508`) |
| Gap | `standstill` is disease-only; a freshly purchased herd inside its 6-day arrival standstill reads `{active:false, movementBlocked:false}` (MC-4) |
| Paging | `detail=herd|cohort|individual`, `cursor`/`limit` (detail capped at 25) |
| Evidence class | source-verified |

### `get_livestock_movements` (`*`, domain `livestock`)

| Field | Value |
|---|---|
| Handler | `foundation.ts:1221`; reads `herdId`, `cursor`, `limit` |
| Response | per matching herd: `herdId`, `premisesId`, `standstill` (disease-only), `certificates` (page-local), `movements`/`page`, `nextCursor`, `total` |
| Paging | `movementPage` clamps cursor ≥ 0 and limit 1..200; default 50 (`livestock-movements.ts:413`; `HERD_MOVEMENT_PAGE = 50`) |
| Gap | provider schema rejects `herdId`/`herd_id` → the call always returns every herd (MC-7) |
| Evidence class | source-verified |

### `manage_livestock action=standstill_status` (`M/A/E`)

| Field | Value |
|---|---|
| Handler | `standstillFollowup` (`registry-livestock-followups.ts:541`) → `standstillStatus` (`livestock-reportable.ts:359`) |
| Response | `active`, `pathogen`, `daysRemaining`, `reportable`, `movementBlocked`, optional `controlZoneMiles` / `standstillRadiusMiles` |
| Gap | reads only `herd.disease`; the arrival standstill and `quarantineUntilDay` are not reported (MC-4, MC-6) |
| Evidence class | source-verified |

### `get_chain_audit` (`*`, domain `chains`)

| Field | Value |
|---|---|
| Handler | `foundation.ts:1271` → `chainAuditReport` (`chain-audit.ts:45`) |
| Response | `rows`, `records`, `summary{complete,missing,waived,total}`, `lastAudit*`, `traceable` |
| Reality | `traceable` is always `false` on a livestock run because livestock duties cannot complete (MC-2, stage 5) |
| Evidence class | source-verified |

## Notes

- `get_livestock_movements` and the other foundation reads are advertised in
  every phase. `manage_livestock` (which owns `standstill_status` and
  `movement`) is only offered in `M/A/E`, so standstill reads are unavailable
  during Night/reflection.
- No read in this stage mutates state; none of the five is a placeholder-marked
  shadow registration.

