# Neighbour farmer (`neighbour-hansen`) audit index

**Entity:** `neighbour-hansen`, "Hansen Family Farm" neighbour, and the claimed NPC farm `npc-hansen`.
**Overall verdict:** Partially functional.
**Technical support:** Partially functional. The neighbour `neighbour-hansen` exists with the exact
catalog attributes (160 acres, corn, 0.8 km north, standing 50), standing is a bounded persisted
value, complaints/drift/trade/donation/equipment-share tools exist, and the elevator queue is
unified. However `npc-hansen` does not exist anywhere in source or catalog: NPC competition is a
generic competitor arena, not a named Hansen farm. Neighbour standing also lives outside the
`COUNTERPARTY` map.
**Economic result:** Not verifiable from source alone. No fixed-seed 365-day run was performed
(runtime not re-probed).

**Evidence setup:** seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. No dispatcher probe was authorized.

## Files
- [stage-identity-and-standing.md](stage-identity-and-standing.md) — stages 1, 2, 3
- [stage-capacity-and-trades.md](stage-capacity-and-trades.md) — stages 4, 5, 6
- [stage-complaints-and-duties.md](stage-complaints-and-duties.md) — stages 7, 8, 9
- [stage-elevator-interaction.md](stage-elevator-interaction.md) — stage 10
- [stage-failures-economics-durability.md](stage-failures-economics-durability.md) — stages 11, 12, 13
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
