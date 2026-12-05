# 108 — Negotiated-sale-and-lease marketer farmer: audit index

## Verdict (separate axes, per prompt §3)

- **Technical support: MOSTLY FUNCTIONAL.** Sessions open from engine marks
  with hidden seeded reservations, counterquotes move round-by-round toward
  the reservation, accepted prices settle exactly one sale / bind exactly
  one lease, Night expiry sweeps open sessions. Two defects: relationship
  is frozen at open (F108-01, Medium, still open) and an *accepted* session
  can settle long after its expiry date at a stale quote (F108-02, Medium).
- **Economic viability: CONDITIONAL.** Negotiation can only move price
  inside published bands (sale 0.5×–2× engine mark; lease rent clamped to
  the Story County band), so it can improve but never manufacture terms.
  Whether multi-round effort beats posted bids on a given seed is not
  re-probed — no profit claim made.
- **Runtime: NOT re-probed** (hard constraint). Claims **source-verified**.

## Persona parameters (fixed, hypothetical — not executed)

| Parameter | Value |
|---|---|
| Seed | `108-negotiated-marketer-v6` (proposed regressions only) |
| Ruleset | Single shipped ruleset |
| Opening scenario | Standard opening; one `output` session (buyer) + one `lease` session (landlord) opened in-year |
| Horizon | 365 days; sessions bounded by catalog `expiry_days`/`max_rounds` |

## Stage documents

1. [01-session-opening.md](01-session-opening.md) — seeded reservation, redaction.
2. [02-counterquotes.md](02-counterquotes.md) — `submitNegotiationOffer` bounds.
3. [03-relationship.md](03-relationship.md) — `negotiationRelationshipFactor` frozen (F108-01).
4. [04-acceptance.md](04-acceptance.md) — one sale / one lease, unique guards.
5. [05-expiry.md](05-expiry.md) — Night sweep, reopen, stale-accepted loophole (F108-02).

## Findings

[findings-and-fixes.md](findings-and-fixes.md): F108-01/F108-02 (Medium),
F108-03 (Low). Resolved items re-verified, not re-reported: redaction
centralized in `publicNegotiationSessions`, Night expiry wired
(`expireNegotiationSessions` via `financialLifecyclesNight`),
caller-forged fair price/standing/price/reserve ignored at open/offer/settle.

## Method

[verification.md](verification.md): §1 inventory, dispatcher chain, caller checks.
