# Stage 5 — Pollinators and storage

Stage verdict: **Partially functional**. Evidence: **source-verified**.

## Scope
`manage_sprayer action=notify|inventory|status`: apiary notice identity, 30-day validity, storage expiry/efficacy, bloom-spray outcome.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | notify/inventory/status actions present once; `siteId` alias now admitted. | source-verified |
| Reachable | notify requires a field id; no apiary existence check. | source-verified — H-36-1 |
| Executed | `notifyPollinators:521` stores notice; `pollinatorNoticeActive:591` read at spray. | source-verified |
| Effective | coverage avoids the bloom debit and bee-side gates; but any apiary id counts. | source-verified — H-36-1 |
| Observable/recoverable | `UNKNOWN_FIELD`, `RECORD_CAP_EXCEEDED` specific; no `UNKNOWN_APIARY`. | source-verified |
| Settled/durable | `POLLINATOR_NOTICE_VALID_DAYS=30`; 12-notice cap; year arithmetic. | source-verified |
| Repeatable/economical | stale notice expires; but free storage can be minted. | source-verified — H-36-2 |

## Complete trace
- **Tool/action and schema:** `manage_sprayer action=notify|inventory|status`.
- **Handler:** `notifyPollinators:521`, `inventoryPesticide:554`.
- **Engine mutation:** appends `PollinatorNoticeRecord` with raw `apiaryId` (`:539`).
- **Scheduler/Night caller:** none; validity computed from clock at read.
- **Persisted state/invariants:** 30-day window, 12-notice cap.
- **Observation/alert:** `sprayerHygieneAlerts` expiry notice for storage.
- **Ledger/NAV:** no charge for notice or storage fill (H-36-2).
- Exact symbols: src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators:521 / #pollinatorNoticeActive:591 / #POLLINATOR_NOTICE_VALID_DAYS:43; src/farmbench/engine/crop-operations.ts:723; src/farmbench/engine/bees.ts:992,1493.

## Positive path
Notify a real apiary for a flowering field; assert full bloom-spray efficacy.

## Negative / guard path
Notify an invented apiary id; assert rejection and that the bloom debit still applies (currently fails: H-36-1).

## Findings raised in this stage
H-36-1 (High), H-36-2 (High), L-36-8 (Low).

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
