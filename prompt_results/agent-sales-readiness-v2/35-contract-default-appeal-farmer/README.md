# 35 — Contract default and appeal farmer

Lens: defaults take a fifty percent haircut and blacklist the buyer; appeal must clear markers.

## Overall verdict

**Not functional.**

- **Technical result:** the haircut code and the appeal handler exist, but the loop is not reachable end-to-end. The `buyer_default:<contractId>` marker that gates the haircut branch is never written, so the buyer-default branch (which is the only writer of the buyer blacklist) never runs. `appeal_contract_default` requires a blacklisted buyer, so it is unreachable too.
- **Economic result:** a seller shortfall does post a real buyback, a lien and a reputation hit. The advertised buyer-default haircut/blacklist/appeal economy is unreachable and cannot move cash or standing.

No runtime probe was run (audit brief). See [[verification]].

## Evidence setup

Seed 42 (audit brief), current ruleset, "standard diversified farm", 365 days. Nothing executed.

## Documents

| Stage | Document |
|---|---|
| 1 Orientation, 2 Collection | [stage-1-2-orientation-and-collection.md](stage-1-2-orientation-and-collection.md) |
| 3 Haircut and delay, 4 Blacklist, 5 Reputation | [stage-3-4-5-haircut-delay-blacklist-reputation.md](stage-3-4-5-haircut-delay-blacklist-reputation.md) |
| 6 Appeal gate, 7 Probe | [stage-6-7-appeal-gate-and-probe.md](stage-6-7-appeal-gate-and-probe.md) |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) |

Findings: [findings-and-fixes.md](findings-and-fixes.md)
Verification: [verification.md](verification.md)
