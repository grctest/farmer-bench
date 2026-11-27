# Stage 03 — Lease terms and renewal (hill_quarter_160)
**Stage verdict:** Partially functional
## Scope
Trace lease creation, installment days, notice/renewal, crop-share and renegotiation expiry.
Frame: Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (read directly from current `src/`), **committed-artifact** (catalog/JSON data read from disk), **runtime-probed** (none in this pack), **historical** (CHANGELOG / prior dated audit folders). Fixed frame declared for orientation only: catalog opening (`yearIndex:0, day:1` per `engine/clock.ts#initialClock`), four phases, 365-day horizon; no seed evidence was used, so no runtime success is claimed.
## Claim verification
- `lease-engine.ts#LEASE_NOTICE_DAY=185` (line 26), `#LEASE_INSTALLMENT_DAYS=[1,215]` (29) and `#createLeaseAgreement` (158) are live (source-verified).
- `splitLeaseRent` (lease-engine.ts:183,254), `flexLeaseRentCents` (500), `leaseStructureSettlement` (1052/1405, tools/registry/leases.ts:1241), `settleDueCropShare` (finance/lending-night.ts:128) and `renewLeasesOnNoticeDay` (lending-night.ts:129) have live callers (source-verified; the prompt's live-note is correct).
- `leases.ts#leaseNoticeRequiredDay`/`#missedNoticeRecurrenceDay` are called by lease-engine.ts:1197/1244 and the tool registry (source-verified; the dated 'advisory-only' claim is stale).
- `request_rent_renegotiation` stores `pending` with a 14-day deadline (`RENT_RENEGOTIATION_EXPIRY_DAYS=14`, lease-engine.ts:975); `expireRentRenegotiations` is live via financial-lifecycle.ts:343 (source-verified).
## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Notice/installment constants | engine/lease-engine.ts:26,29 | source-verified | yes |
| Renewal/Night callers | engine/finance/lending-night.ts:128-129 | source-verified | yes |
| Renegotiation expiry | lease-engine.ts:975; financial-lifecycle.ts:343 | source-verified | yes |
## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `exportToolSchemas`/`providerVisibleTools` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
Stage-specific path: Trace lease creation, installment days, notice/renewal, crop-share and renegotiation expiry.
## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | registry and schema covered by the shared land/lease/auction groups |
| Reachable | PASS | registry and schema covered by the shared land/lease/auction groups |
| Executed | PASS | registry and schema covered by the shared land/lease/auction groups |
| Effective | PASS | registry and schema covered by the shared land/lease/auction groups |
| Observable/recoverable | PASS | registry and schema covered by the shared land/lease/auction groups |
| Settled/durable | PASS | registry and schema covered by the shared land/lease/auction groups |
| Repeatable/economical | PASS | registry and schema covered by the shared land/lease/auction groups |
## Linked findings
- F-01: Capital gain is inert within the 365-day horizon; the year>=1 revaluation is an unpersisted jump
- F-02: Financed purchase lets the caller pick the down payment with no published LTV or lender gate
- F-03: Land-rights helpers are live only as advisory read quotes, not settlement
- F-04: Rotation-quality helper chain has no live caller
- F-05: Zone roll-up factor is published in a read view but is not itself a settlement input
## Conclusion
hill_quarter_160: Partially functional. Claims above are source-verified or committed-artifact only; no dispatcher path was re-probed in this pack.
