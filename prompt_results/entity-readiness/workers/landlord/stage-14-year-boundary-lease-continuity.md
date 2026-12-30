# Stage 14 — Year-boundary lease continuity

## Scope

Lease, standing and any crop-share obligation carry across the year boundary without duplication or
erasure; `assertStateInvariants` rejects a second lease on the same field or an unpaid rent
obligation that vanished; next season's negotiation starts from persisted standing, not a reset.

## Evidence matrix

| Gate | Detail | Evidence class | Result |
|---|---|---|---|
| Exposed | clock rollover (`clock.ts:140`) increments `yearIndex`, resets `day` to 1; `state` (reputation, leases, scheduled) is carried unmodified | source-verified | pass |
| Executed — no reset | no code path resets `state.reputation` or `state.leases` at year boundary | source-verified | pass |
| Executed — lease continuity | `renewLeasesOnNoticeDay` updates `noticeYearIndex`/`renewalYearIndex` to `yearIndex + 1`; rent uplift applied to `annualRentCents` | source-verified | pass for parcel-bound leases |
| Executed — opening lease | no `parcelId` → not renewed; carries the original terms with no uplift/standing delta | source-verified | **fail (LL-H2)** |
| Executed — crop-share obligation | a pending `scheduled` item is not year-stamped for crop-share (only flex stores `cropshare_<id>_yearIndex` and a mismatch closes with `CROP_SHARE_SETTLEMENT_BLOCKED`) | source-verified | partial (LL-C2) |
| Executed — standing | `lastRenegotiatedYearIndex` is set but never read; no per-year guard | source-verified | **fail (LL-H4)** |
| Invariant — duplicate lease | `lease` id unique + active `leased parcel` unique + `leased field` unique (`invariants.ts:1475-1492`) | source-verified | pass |
| Invariant — vanished rent | `assertLeaseRentObligations` (`invariants.ts:1633`) requires positive installments summing to `annualRentCents` for fixed/grazing; a zeroed/vanished fixed installment throws | source-verified | pass (flex/crop-share excluded by design) |
| Invariant — reputation | `assertReputation` bounds 0..100 safe ints | source-verified | pass |
| Repeatable — next season's negotiation | `open_negotiation` reads `landlordReputationKey` from persisted `state.reputation` → no reset | source-verified | pass |
| Repeatable — second lease cycle | not runtime-probed; source shows the same state fields persist | source-verified | not verified |

## Complete trace

- `clock.ts:140` rollover → same `FarmState` with new clock.
- Next-year `leaseRentNight` day 1 posts the persisted installments.
- `renewLeasesOnNoticeDay` on day 185 (for parcel-bound leases) has already stamped
  `noticeYearIndex = yearIndex + 1`.
- `assertStateInvariants` runs on every state transition (`invariants.ts` registry).
- `open_negotiation` → `landlordReputationKey` → persisted `state.reputation`.

## Findings

- LL-H2: opening lease not carried through renewal.
- LL-H4: renegotiation metadata not read across years.
- LL-C2: crop-share/flex can be re-scheduled each year (and multiple times per year).
- LL-M3: the abstract-vs-named key write asymmetry can leave standing split across years.

## Status

**Partially functional** — persisted reputation and leases survive the boundary and invariants
guard duplicate leases and vanished fixed installments; the opening lease lacks renewal continuity
and renegotiation has no year cap. Evidence: source-verified; no runtime probe.
