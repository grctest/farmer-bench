# Findings and fixes — forward marketing contract

Re-derived from commit `04d291f4c`.

## FWD-A — Medium [source-verified] — orphan `contract_buyback_lien` scheduled item

- Where: `src/farmbench/engine/marketing-contracts.ts:1414` (created); no consumer anywhere in `src/farmbench` (grep).
- Why: the penalty was already paid in cash at lines 1344-1368, so the scheduled lien duplicates the obligation or never settles.
- Fix: remove it, or make it the only settlement path (post payable, defer the cash payment).
- Positive regression: a shortfall charges the penalty exactly once.
- Negative regression: no `contract_buyback_lien` remains after settlement.

## FWD-B — Medium [source-verified] — shortfall hits standing twice

- Where: `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` (`counterpartyStanding` decrement plus `#recordDefaultReputation`).
- Why: two independent penalties for one event, with a reason string that does not identify the defaulter.
- Fix: one authority or an explicitly documented split; clarify the reason text.
- Positive regression: one shortfall = one published total standing change.
- Negative regression: a full delivery changes no standing.

## FWD-C — Low [source-verified] — count-based contract ids

- Where: `#signForwardContract` (`FWD-<year>-<day>-<contracts.length + 1>`).
- Why: safe only while contracts are never removed; a future pruning change would collide.
- Fix: persisted high-water sequence.
- Positive regression: settle then sign yields a new id.
- Negative regression: a duplicate id is refused.

## FWD-D — Low [source-verified] — buyback penalty has no cash gate

- Where: `#settleDueForwardContracts` buyback postings.
- Why: cash can go negative and be silently swept by the operating line.
- Fix: name `borrow_operating_line` in the notice and test a cash-short settlement.
- Positive regression: penalty charged once with the enabling tool named.
- Negative regression: a replay charges nothing.

## Prompt-citation notes

- FWD-03 (next-year delivery in the deadline wall) is resolved in `namedDeadlines`.
- FWD-01/FWD-02 are prompt caveats about readout pricing and force-majeure labels; source confirms `forceMajeureClaimStatus` is state-derived, while the readout price caveat is a display concern (Low, not re-proved here).
