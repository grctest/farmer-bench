# 35 — Contract default and appeal farmer

Lens: defaults take a fifty percent haircut and blacklist the buyer; appeal must clear markers.

## Overall verdict

**Not functional** (original verdict -> enhanced verdict: **Not functional -> Not functional**, unchanged).

**Enhancement pass:** 3 findings confirmed (F35-1, F35-3, F35-5), 1 corrected (F35-4, Medium -> Low: the default marker is observable in the observation contracts slice; only scheduled collections are hidden), 1 invalidated (F35-2: `file_force_majeure` and the safety-inspection tools are registered and do write the evidence), 1 new (NEW-01: appeal evidence is not scoped to the appealed buyer). The verdict is unchanged because the `buyer_default:` marker still has no writer, so no buyer can be blacklisted and the appeal remains unreachable. No runtime probe was run.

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
