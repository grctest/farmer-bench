# Path 5 - Standing persistence across re-sign and phase boundary

Claim under test: `buyerDefaultKey` must survive a re-sign attempt and a phase
boundary.

## Source evidence (source-verified)

- The marker is stored in `programsState.applications` (`marketing-contracts.ts:151`),
  which is part of `FarmState` and is persisted by the run store like any other
  state (`lat.md/persistence.md#Run store`); it is not scratch, so a phase
  tick or snapshot round-trip keeps it.
- Signing checks `extendedSystems.marketSalePaths.blacklistedBuyers` first and
  returns `BUYER_BLACKLISTED` with `appealTool: appeal_contract_default`
  (`marketing-contracts.ts`, around `:480`) - a re-sign with the same buyer is
  refused while listed.
- Delivery checks `buyerStandingBlock` each due contract and skips a suspended
  buyer with one persisted `NOTICE-CONTRACT-BUYER-BLOCKED-<id>` notice
  (`marketing-contracts.ts:1096`), so the state survives repeated passes without
  duplicate notices.
- The appeal path is the only remover of the list entry; it restores 30
  reputation points and is evidence-gated (`appealEvidenceSatisfied`).
- The default marker itself (`buyer_default:<contractId>`) is never deleted;
  it is read on each deferred-payment evening.

## Observed state changes

Persisted `programsState.applications` and
`extendedSystems.marketSalePaths.blacklistedBuyers`/`counterpartyStanding` do
not change across a phase boundary; they change only on a default or an
accepted appeal.

## Rejection codes

`BUYER_BLACKLISTED` on re-sign; `CONTRACT_BUYER_BLOCKED` notice on delivery.

## Score effect

The buyer's standing multipliers stay depressed until an appeal, affecting all
later prices/terms through that counterparty.

## Verdict

PASS (source-verified). Note the marker list is never pruned (finding F2).
