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
