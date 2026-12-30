# Stage 7 — Failure modes and recovery (Repeatable and economical gate)

Scope: enumerate a missing counterparty key, an out-of-range standing, a blocked sale on
low standing, a missed lease notice and a caller-forged band. Verify each rejection is
specific, non-destructive and recoverable.

## Verdict

**Fail (source-verified).** Three of the five failure modes are incomplete: a missed lease
notice on the opening lease is silently ignored, low standing never produces a rejection
(the renewal refusal is cosmetic), and the only recovery tool for a pending renegotiation is
not dispatchable.

## Failure-mode matrix

| Failure | Behaviour | Specific? | Non-destructive? | Recoverable? | Class |
|---|---|---|---|---|---|
| Missing counterparty key | `getCounterpartyReputation` returns a neutral default record (`reputation.ts:136-148`); no error | n/a | yes | yes | `source-verified` |
| Unknown `landlordId` on `create_lease` | `UNKNOWN_LANDLORD` with `{landlordId}`, state unchanged (`registry/leases.ts:601-609`) | yes | yes | yes (retry with catalog id) | `source-verified` |
| Out-of-range standing | `adjustReputation` clamps to 0..100 (`reputation.ts:238-243`, `clampScore`) | yes | yes | n/a | `source-verified` |
| Caller-forged band/score | no tool accepts a score; `open_negotiation.relationshipScore` is in `ignoredArgs` (`advanced-systems.ts:486-494`) | yes | yes | n/a | `source-verified` |
| Missed lease notice (opening lease) | **no effect**: `renewLeasesOnNoticeDay` skips `parcelId === undefined` with `timely === null` (`lease-engine.ts:1659-1661`) — no uplift, no standing delta, no notice | **no** | yes | no | `source-verified` |
| Low landlord standing (< 15) at renewal | `leaseRenewalTerms.renews = false`, notice says `refused`, agreement stays active and keeps billing (`lease-engine.ts:1650-1740`) | partially (notice only) | yes | **no** | `source-verified` |
| Pending renegotiation decision | `decide_rent_renegotiation` is rejected by the closed validation schema (no `decision` key) | schema error, not domain | yes | **no** (must wait for expiry) | `source-verified` |
| Second active lease on one parcel | `leaseIdentityConflict` → duplicate code, state unchanged (`lease-engine.ts:186-218`) | yes | yes | yes | `source-verified` |
| Expired renegotiation request | `decideRentRenegotiationForState` → `EXPIRED` at decision time, but a Night-swept request returns `ALREADY_DECIDED` (`lease-engine.ts:1946-1975`) | partially | yes | no | `source-verified` |

## Recovery paths

- Unknown landlord → correct the id and retry (`create_lease` lists catalog landlords).
- Late rent → pay on a later day; standing already docked −4 once; standing can be rebuilt
  by an accepted renegotiation (+1) or a timely renewal (+1).
- Pending request → expires after 14 days via `expireRentRenegotiationsForState` (Night
  sweep) and is refused at decision time; no rent moved, state consistent.
- Notification gaps: no notice is emitted when a pending request expires.

## Economic exploit surface (source arithmetic, not a measured run)

- Each accepted renegotiation: rent becomes `0.9 × fair` and standing +1 (`+400 c` NAV).
  `lastRenegotiatedYearIndex` is written by `withLeaseAnnualRent` (`lease-engine.ts:342-357`)
  and **never read** anywhere in `src/` (`grep`), so the cut can be repeated in the same
  lease-year; no caller-side landing limit exists (`decideRentRenegotiationForState`).
- `leaseRenewalTerms` at score 100 gives `0.95×` rent; at score 0 gives `1.05×` and a
  cosmetic refusal.
- Combined with a dispatchable `decide_rent_renegotiation`, an agent could drive rent down
  by ~10% per accepted request and farm the NAV bucket by +400 c per accept. This is the
  historical `LH-H1` + `LL-H4` exploit; currently it is blocked only by LHS-C1 (the dead
  schema), not by a game rule.

## Findings

- **LHS-H1**, **LHS-H2**, **LHS-H3**, **LHS-M5**, **LHS-L3**, **LHS-C1** — see
  [findings-and-fixes.md](findings-and-fixes.md).

