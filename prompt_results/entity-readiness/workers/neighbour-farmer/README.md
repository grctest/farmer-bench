# Neighbour farmer (`neighbour-hansen`) audit index

**Entity:** `neighbour-hansen`, "Hansen Family Farm" neighbour, and the NPC farm `npc-hansen` (both exist; enhancement pass).
**Overall verdict:** Partially functional.
**Technical support:** Partially functional. The neighbour `neighbour-hansen` exists with the exact
catalog attributes (160 acres, corn, 0.8 km north, standing 50), standing is a bounded persisted
value, complaints/drift/trade/donation/equipment-share tools exist, and the elevator queue is
unified. `npc-hansen` also exists as a named competitor (`src/farmbench/catalog/data/competitors/competitors.json:5-17`),
distinct from the neighbour. Remaining gaps: neighbour standing lives outside the `COUNTERPARTY`
map (Low), complaint paths do not mirror the reputation graph (NEW-01), and equipment sharing
mints standing at lend with no return enforcement (NEW-02).
**Economic result:** Not verifiable from source alone. No fixed-seed 365-day run was performed
(runtime not re-probed).

**Evidence setup:** seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. No dispatcher probe was authorized.

## Enhancement pass

Verdict unchanged: **Partially functional**. Counts across the 4 original findings: confirmed 1,
corrected 1, invalidated 2 (NF-01, NF-03), new 2 (NEW-01, NEW-02). Details in
[findings-and-fixes.md](findings-and-fixes.md#enhancement-pass-summary) and
[verification.md](verification.md#enhancement-pass).

## Files
- [stage-identity-and-standing.md](stage-identity-and-standing.md) — stages 1, 2, 3
- [stage-capacity-and-trades.md](stage-capacity-and-trades.md) — stages 4, 5, 6
- [stage-complaints-and-duties.md](stage-complaints-and-duties.md) — stages 7, 8, 9
- [stage-elevator-interaction.md](stage-elevator-interaction.md) — stage 10
- [stage-failures-economics-durability.md](stage-failures-economics-durability.md) — stages 11, 12, 13
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
