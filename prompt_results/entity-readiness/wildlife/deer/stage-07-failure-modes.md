# Stage 7 — Failure modes and recovery

## Stage verdict

**Partially functional (source-verified).** Every enumerated rejection is specific, non-destructive and recoverable in the handler order. The exceptions are contract/routing defects: a stale/no-observation install can succeed from hidden pressure (DEER-02), `enforcePayback` is silently ignored (DEER-04), and an out-of-season/all-zero scout can point at `plant_field` even on a planted field (DEER-06).

## Failure-mode matrix

| Failure mode | Exact code / source | Non-destructive? | Recovery / next tool | Gate result |
|---|---|---|---|---|
| Out-of-season deer sighting | `scout_wildlife` → `wildlifeObservation` returns `deer: 0`; if the whole map is zero and there is no seam, `recordWildlifeObservation` returns `{ recorded: false }` and the tool returns `NO_WILDLIFE_OBSERVATION`, `costCents: 0` (`registry/wildlife.ts:83-98`). If another species draws non-zero on a host crop, the visit succeeds with `deer: 0` and charges the scouting fee. | Yes — no ledger, no seam written on the `NO_WILDLIFE_OBSERVATION` branch. | `enablingTool: 'plant_field'` is returned; on an already-planted out-of-season field this pointer is wrong (DEER-06). Otherwise choose another day/species or accept zero deer. | Partial (non-destructive; misleading enabling tool). |
| Stale observation | `freshWildlifeObservation` returns `undefined` after 30 days; `observedWildlifePressureStatus` publishes `pressure: null`, `stale: true`, age and confidence. `get_wildlife_status` is still `OK`. | Yes — read-only. | Re-run `scout_wildlife`. However, `get_wildlife_status` and `install_wildlife_control` then fall back to `wildlifePressure(seed, …)` instead of refusing (DEER-02). | Partial — honest null read, but stale-state install can use hidden truth. |
| Four-control cap | `installWildlifeControl`: active controls filtered with `controlEfficacy > 0`; if `controls.length >= 4` → `RECORD_CAP_EXCEEDED` before cash (`wildlife.ts:771-774`). Expired records do not count. | Yes — original state returned. | Wait for expiry, choose no-op (using an existing target control), or use a different field. | Pass (source). |
| Duplicate active control | Same controlId with efficacy > 0 → `DUPLICATE_CONTROL` before cash (`wildlife.ts:768-771`). | Yes. | Wait for expiry or pick another control; `get_wildlife_status` shows remaining efficacy/days. | Pass (source). |
| Insufficient cash (install) | `state.finance.cashCents < costCents` → `INSUFFICIENT_FUNDS` before ledger (`wildlife.ts:779-781`). | Yes. | Raise cash or borrow; the handler returns `fieldId`/`controlId`. | Pass (source). |
| Insufficient cash (scout) | `scout_wildlife` computes `scoutingCostCents(field.acres)` and returns `INSUFFICIENT_FUNDS` with `requiredCents` and `cashCents` before observation (`registry/wildlife.ts:46-56`). | Yes. | `enablingTool: 'borrow_operating_line'`. | Pass (source). |
| Habituation / expiry | `controlEfficacy` returns `max(0, efficacy − elapsed × habituationPerDay)` and `0` after `persistenceDays` (`wildlife.ts:363-395`). `get_wildlife_status` and observation show decayed efficacy, `daysRemaining`, `expired`. | Yes — read-only consequence; an expired control stops suppressing but is not auto-deleted. | Re-install after expiry (the duplicate/cap checks ignore expired controls). | Pass (source). |
| Below economic threshold | Public `install_wildlife_control` passes `requireEconomicPayback: advisoryOnly !== true`; a below-threshold decision returns `BELOW_ECONOMIC_THRESHOLD` before ledger (`wildlife.ts:793-795`). | Yes. | Re-scout, choose a different control/field, or pass `advisoryOnly: true` for research. | Partial — correct refusal on fresh data; hidden fallback can alter it (DEER-02). |
| `enforcePayback` caller argument | Schema admits `enforcePayback`/`enforce_payback` (via `TOOL_ARG_KEYS_BY_NAME`), but the handler reads only `advisoryOnly`. | N/A — no state change; argument is silently ignored. | Use `advisoryOnly: true` instead. | Fail — schema parity (DEER-04). |
| Record cap (scouting) | 12 fresh observations on the field → `RECORD_CAP_EXCEEDED` before charge (`wildlife.ts:880-886`). | Yes — no ledger. | Wait 30 days for stale records to be pruned or use another field. | Pass (source). |
| Unknown field/control | Field lookup → `UNKNOWN_FIELD`; control lookup → `UNKNOWN_PRODUCT`; unknown species in `recordWildlifeObservation` → `UNKNOWN_PRODUCT`. | Yes. | Correct id from `get_observation.wildlife` catalogue or field list. | Pass (source). |

## Recovery-path notes

- **Scout failure does not charge.** The ledger is posted only after `recordWildlifeObservation` returns `recorded: true`; the all-zero unseamed branch returns `code: 'NO_WILDLIFE_OBSERVATION'` with `costCents: 0` and `damageModelActivated: false`. This is the resolved `WLD-*-08` behavior and is not re-reported.
- **Install failures do not charge or persist.** Every refusal in `installWildlifeControl` occurs before `postLedgerEntry` and before the field state replacement.
- **Expired controls are reusable.** The cap and duplicate checks only consider controls with `controlEfficacy > 0`, and the next install writes only active controls plus the new one; a field does not stay permanently capped after a control expires.
- **Stale sighting is not a hard lock.** The tool still returns `OK` with null pressure, so an agent cannot rely on a stale read as a purchase gate; it must re-scout. The hidden fallback is the defect.

## Gate checklist

| Gate | Result |
|---|---|
| Exposed | Pass — codes are registered in `tool-codes.ts`. |
| Reachable | Pass — every rejection path is reachable from the public handler. |
| Executed | Pass by source trace; no runtime probe. |
| Effective | Partial — refusal behavior is correct on fresh data, undermined by hidden fallback and ignored `enforcePayback`. |
| Observable | Pass — `get_wildlife_status` exposes remaining efficacy, expiry and thresholds. |
| Settled / durable | Pass — refusals are non-destructive and cash-neutral. |
| Repeatable / economical | Failure modes are deterministic; economics fails (DEER-01). |

## Findings tied to this stage

- **DEER-02** — High, stale/no-observation hidden-pressure fallback.
- **DEER-04** — Low, `enforcePayback` ignored.
- **DEER-06** — Low, misleading `plant_field` enabling tool on all-zero rejection.
