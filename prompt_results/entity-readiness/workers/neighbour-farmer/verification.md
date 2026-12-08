# Neighbour-farmer verification

## Fixed evidence setup
- Seed: 42
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- No dispatcher probe was run; runtime behaviour is **not re-probed**.

## What was verified (source-verified)
- `neighbour-hansen`: kind farm, 160 acres, crop corn, 0.8 km, north, standing 50
  (`neighbours.json:5-14`).
- `createNeighbourState`, `findNeighbour`, `communityStandingBand`,
  `communityStandingMultiplier`, `communityTermsMultiplier` (`community.ts`).
- `adjustNeighbourStanding` bounded 0..100 and persisted (`community.ts:570`).
- `recordNeighbourComplaint`, `driftComplaintRisk`, `recordDriftComplaint` (`community.ts`).
- `COUNTERPARTY` contents (`reputation.ts:18-42`).
- `share_equipment`/`return_equipment` persist a loan, machine `onLoanTo`, condition and fee
  (`tools/registry/community.ts:1137,1267`).
- `trade_with_neighbour`, `donate`, `file_complaint`, `respond_to_complaint` are registered
  (`tools/registry/community.ts`).
- Unified farm + NPC elevator queue (`elevator.ts:1385-1410`).
- `waterSetbackGate` (`community.ts:704`).

## What could not be verified
- Any named `npc-hansen` entity (it does not exist).
- That neighbour standing directly gates elevator slots.
- Runtime success of any trade/complaint path.
- Economic viability and year-boundary durability.
- `counterpartyKind` in `negotiation.ts` (stale symbol).

## Queries used (rg patterns via the grep tool)
- `neighbour-hansen|npc-hansen|Hansen`
- `COUNTERPARTY|neg-landlord-standard|landlord|counterpartyKind|negotiationToolEntries`
- `trade_with_neighbour|lend_equipment|borrow_equipment|file_complaint|respond_to_complaint|donate`
- `lend|borrow|equipment`
- `npc|NPC|competitor|Competitor` in `competitor-arena.ts`

## Evidence-class summary
- source-verified: NF-01..NF-04 and the stage matrices above.
- committed-artifact: none relied upon.
- runtime-probed: none.
- historical: none relied upon.

## Enhancement pass

Re-verified against current source (no run, no dispatcher, no lat CLI):

- NF-01 invalidated: `src/farmbench/catalog/data/competitors/competitors.json:5-17` defines
  `npc-hansen` with exactly the documented attributes; `src/farmbench/engine/competitor-arena.ts:57-101`
  materializes each competitor; `src/farmbench/engine/negotiation.ts:39` classifies `npc-` as
  `npc_farm`. The committed test `tests/unit/entity-readiness/workers-neighbour-farmer.test.ts:238`
  asserts a default run contains it.
- NF-02 corrected to Low: `COUNTERPARTY` still has no neighbour key
  (`src/farmbench/engine/reputation.ts:18-42`), but `neighbour:<id>` records are seeded at opening
  (`src/farmbench/engine/scenario.ts:806-810`) and resolved by `get_reputation`
  (`src/farmbench/tools/registry/community.ts:421-447`).
- NF-03 invalidated: `counterpartyKind` is exported at `src/farmbench/engine/negotiation.ts:31-66`.
- NF-04 confirmed: `share_equipment` / `return_equipment` at `src/farmbench/tools/registry/community.ts:1137`, `:1267`.
- NEW-01: `recordNeighbourComplaint` (`src/farmbench/engine/community.ts:625-642`) never mirrors
  `neighbour:<id>`; additional callers in `bees.ts:1801-1811` and `livestock-husbandry.ts:1732-1736`.
- NEW-02: `share_equipment` credits +5 standing at lend (`src/farmbench/tools/registry/community.ts:1240-1245`);
  `return_equipment` (`:1322-1339`) has no standing or due-day check and no Night consumer exists for `communityEquipmentLoans`.

Could not re-verify: runtime behaviour, elevator slot contention at runtime, second season, 365-day terminal state, relationship profitability. Runtime not re-probed.

Queries used: grep `npc-hansen|npc_hansen`, `counterpartyKind`, `mirrorNeighbourStanding|recordCommunityReputation`,
`recordNeighbourComplaint|recordComplaint(`, `communityEquipmentLoans`, `onLoanTo`; direct reads of the cited files.

Evidence-class summary: source-verified for all material claims above; committed-artifact for the unit-test reference; runtime-probed 0; historical 0.
