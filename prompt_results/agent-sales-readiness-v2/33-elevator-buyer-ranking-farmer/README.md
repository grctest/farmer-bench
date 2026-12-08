# 33 — Elevator buyer ranking farmer

Lens: offers ranked by net revenue with caller-supplied basis; competitor occupancy may not touch the queue or price.

## Overall verdict

**Partially functional** (original verdict -> enhanced verdict: **Partially functional -> Partially functional**, unchanged).

**Enhancement pass:** 2 findings confirmed (F33-3, F33-4), 2 corrected (F33-1: the no-`buyerId` scenario is latent in normal play, the reachable variant is rank exclusion at settlement; F33-2: settlement also consumes the load before pricing the queue), 0 invalidated, 2 new (NEW-01 booking removes the buyer from the ranking; NEW-02 deferred payload reports the storage structure as `dest`). F33-1's proposed fix was improved because it would have overridden the haul-time `buyerId`. No runtime probe was run.

- **Technical result:** the ranking stack is live. `elevatorBuyerAlternatives` is called by `rankHaulDestinations`, which is called by `get_elevator_matrix`, `haul_load`, `settle_elevator` and `sell_spot` (scheduleHaul). Net-revenue ordering is correct and deterministic. Caller price/basis/premium are ignored at settlement and echoed in `ignoredArgs`.
- **Economic result:** destination premium/basis reaches the settled price, freight is paid on the haul, and queue idle cost is posted. Two seams weaken it: `settle_elevator` does not default to the top-ranked buyer, and the ranking queue model differs from the settlement queue model.

No runtime probe was run (audit brief). See [[verification]].

## Evidence setup

Seed 42 (audit brief; the prompt suggests `--seed 1`), current ruleset, opening scenario "standard diversified farm", horizon 365 days. Nothing was executed, so all behavioural claims are **source-verified**, not runtime-probed.

## Documents

| Stage | Document |
|---|---|
| 1 Orientation, 2 Alternatives | [stage-1-2-orientation-and-alternatives.md](stage-1-2-orientation-and-alternatives.md) |
| 3 Basis rejection | [stage-3-basis-rejection.md](stage-3-basis-rejection.md) |
| 4 Competitor occupancy, 5 Queue interaction | [stage-4-5-competitor-occupancy-and-queue.md](stage-4-5-competitor-occupancy-and-queue.md) |
| 6 Rank tool, 7 Realized buyer, 8 Settlement evidence | [stage-6-7-8-rank-realized-settlement.md](stage-6-7-8-rank-realized-settlement.md) |

Findings: [findings-and-fixes.md](findings-and-fixes.md)
Verification: [verification.md](verification.md)

## Design references

`lat.md/marketing-channels.md#Elevator and freight`, `lat.md/events-markets.md#Supply shocks and competitors`, `lat.md/community-welfare.md#Counterparty reputation`.
