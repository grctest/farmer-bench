# Stage: reservation authority

Information path: the hidden walk-away price must derive from persisted engine
state, not from a caller argument, so an agent cannot choose its own threshold.

Docs: `lat.md/enterprise-economics.md#Options and negotiation`.

## Source authorities

- `src/farmbench/engine/negotiation.ts#seededReservationPriceCents`
  (`:181-217`): `R = max(1, round(fair * (1 + effectiveSpread + noise)))`,
  where `spread = profile.reservation_spread_pct / 100 * relationshipFactor`,
  `noise = (uniform(seed,'negotiation',openedDay,`${sessionId}:reservation`,0) - 0.5) * spread * 0.4`,
  and the direction sign comes from `subjectKind`.
- `src/farmbench/engine/negotiation.ts#createNegotiationSession`
  (`:280-336`) resolves `fairPriceCents`, `relationshipScore` and the seed from
  engine/catalog inputs and persists `reservationPriceCents`, `fairPriceCents`
  and `runSeed` on the session.
- `src/farmbench/tools/registry/advanced-systems.ts#openNegotiationTool`
  (`:355-495`): `fairPriceCents`, `relationshipScore`, `bidSpreadFraction` and
  `reserve` supplied by the caller are echoed as `ignoredArgs` (`:441-455`);
  the fair price comes from the market mark, lot value or catalog subject mark.
  `sessionId` is **not** ignored: a caller value is used verbatim (`:416-418`).

## Verified behavior

- The caller cannot set `reservationPriceCents` directly; it is not a tool
  argument and is recomputed at open from engine inputs.
- The caller can choose the `sessionId`, which is part of the RNG coordinate.
  Different ids on the same seed/day give different hidden thresholds, so a
  caller can sample thresholds by opening sessions under chosen ids (also by
  opening many sessions, whose default ids increment). This is bounded in
  practice by the per-phase round budget and the 400-session invariant cap, and
  evaluating a draw still needs the accept/reject oracle. Recorded as
  F-34-3 (Low): prefer a server-allocated sequence for the draw coordinate.
- Reopen re-seeds from the reopen day (`negotiation.ts:534-545`), which is the
  documented mitigation for bisection - but only across days; see
  `stage-inference-channel.md`.

Runtime: not re-probed.
