# Negotiated-sale-and-lease marketer farmer — audit index

Narrow strategy: use multi-round negotiation to set both crop-sale price and lease rent rather than accepting posted bids, exercising reservation-price, relationship and session-expiry rules across two domains.

## Overall verdict: Partially functional

(original verdict -> enhanced verdict: Partially functional -> Partially functional)

- Technical result: sessions, hidden reservations, bounded counterquotes, expiry sweep, negotiated sale settlement and negotiated lease binding are wired through public tools. One relationship mechanic is incomplete: conceded rounds never update persisted relationship score/factor (F108-01). One engine-level trust-boundary smell remains (F108-02, Low). The enhancement pass confirms both and adds NEW-01 (Medium): settlement binds the session's agreed price but trusts a caller lot id and quantity.
- Economic result: **not re-probed**. No dispatcher probe was authorized, so negotiated-price advantage over posted bids is not measured.

### Enhancement pass

| Disposition | Count |
|---|---|
| Confirmed | 2 (F108-01, F108-02) |
| Corrected | 0 |
| Invalidated | 0 |
| New | 1 (NEW-01 Medium) |

## Fixed setup

- Seed: 42
- Ruleset: current single ruleset
- Opening scenario: standard diversified farm
- Horizon: 365 days
- Runtime: not re-probed.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Session opening | [stage-session-opening.md](stage-session-opening.md) | Fully functional |
| 2 Counterquotes | [stage-counterquotes.md](stage-counterquotes.md) | Fully functional |
| 3 Relationship | [stage-relationship.md](stage-relationship.md) | Partially functional (F108-01) |
| 4 Acceptance | [stage-acceptance.md](stage-acceptance.md) | Partially functional (NEW-01) |
| 5 Expiry | [stage-expiry.md](stage-expiry.md) | Fully functional |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): 2 Medium (F108-01, NEW-01), 1 Low (F108-02).

## Verification

See [verification.md](verification.md).
