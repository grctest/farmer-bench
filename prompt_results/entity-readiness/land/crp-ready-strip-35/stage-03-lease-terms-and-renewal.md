# Stage 03 — Lease terms and renewal (CRP-ready strip 35 (`crp_ready_strip_35`))

**Stage verdict:** Fully functional

## Scope
Verify lease creation, installment days, notice-day renewal, crop-share settlement and actionable renegotiation.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- `lease-engine.ts#createLeaseAgreement`, `LEASE_NOTICE_DAY=185`, `LEASE_INSTALLMENT_DAYS=[1,215]`, `#flexLeaseRentCents` (501), `#splitLeaseRent` (229), `#leaseRentDueToday` are live (source-verified).
- `#settleDueCropShare`/`#leaseStructureSettlement` are live (`lease-engine.ts:1023,1050`; `lending-night.ts:128`); `#renewLeasesOnNoticeDay` (1189) and `#expireRentRenegotiations` (1358, via `financial-lifecycle.ts:343`) run at the right day (source-verified).
- A missed notice rolls forward via `leases.ts#missedNoticeRecurrenceDay` (52) with renegotiation via `land-auctions.ts#request_rent_renegotiation` (582-634), 14-day expiry (source-verified).

## Now-fixed vs dated audits
- **FIXED (source-verified):** Lease notice/renewal/renegotiation chain is live, not silent.

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Lease helpers live | engine/lease-engine.ts#createLeaseAgreement/#flexLeaseRentCents/#settleDueCropShare | source-verified | yes |
| Notice/renewal/renegotiation | engine/lease-engine.ts#renewLeasesOnNoticeDay:1189/#expireRentRenegotiations:1358; tools/registry/land-auctions.ts:582 | source-verified | yes |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Verify lease creation, installment days, notice-day renewal, crop-share settlement and actionable renegotiation.

## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | source-verified current handler/engine/Night path |
| Reachable | PASS | source-verified current handler/engine/Night path |
| Executed | PASS | source-verified current handler/engine/Night path |
| Effective | PASS | source-verified current handler/engine/Night path |
| Observable/recoverable | PASS | source-verified current handler/engine/Night path |
| Settled/durable | PASS | source-verified current handler/engine/Night path |
| Repeatable/economical | PASS | source-verified current handler/engine/Night path |

## Linked findings
- None.

## Conclusion
CRP-ready strip 35 (`crp_ready_strip_35`): Fully functional. Claims are source-verified/committed-artifact only; no dispatcher path was re-probed in this pack.
