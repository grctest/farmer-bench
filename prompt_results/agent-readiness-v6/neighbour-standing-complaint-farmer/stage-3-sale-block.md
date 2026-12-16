# Stage 3 - Sale block

Verdict: **Fully functional** for the neighbour-facing outlets.

Goal: `neighbourSaleBlock` gates the relevant outlets and returns the specific enabling tool.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Engine | `neighbourSaleBlock` (`src/farmbench/engine/community.ts:372`) | source-verified |
| Outlets | `trade_with_neighbour` (`src/farmbench/tools/registry/community.ts:998`), `deliver_to_coop` (`:589`), `donate` (`:1470`) | source-verified |
| Refusal content | returns `code`, `enablingTool`, optional `disposal` - e.g. `HONEY_WITHDRAWAL_ACTIVE` -> manage_bees, `TRACEABILITY_INCOMPLETE` -> record_chain_audit, graded/finished-good gates with disposal tools | source-verified |
| Shared gate | delegates to `sharedOutletLotBlock` for lot hold/residue/soundness parity with other outlets (`community.ts:405` area) | source-verified |
| Standing pricing | `communityTermsMultiplier` (`:152`) prices neighbour trade by standing; `averageCommunityStanding` feeds NAV book quality via `communityStandingNavHint` (`:1774`) | source-verified |
| NAV | `src/farmbench/engine/scoring.ts` prices neighbour standing (`standingCents`, folded into the environmental-quality bucket) and neutralizes donation-originated standing | source-verified |

## Gate results

- Exposed/reachable: pass - outlets are ordinary registered tools.
- Executed: pass - the block runs inside each handler before inventory or cash moves.
- Effective: pass - refusals are specific and state-derived; standing changes prices and NAV.
- Observable: pass - code + enabling tool returned.
- Settled/durable: pass - a refusal mutates nothing; standing persists.
- Repeatable: pass.

Note (not a finding): `neighbourSaleBlock` is a safety/traceability gate rather than a standing-based ban; neighbour standing influences price terms and NAV instead of hard-blocking. That matches the design in `lat.md/community-welfare.md#Community standing`.

No findings at this stage.
