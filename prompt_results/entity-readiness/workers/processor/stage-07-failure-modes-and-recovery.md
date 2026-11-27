# Stage 7: Failure modes and recovery

## Claim under audit

Enumerate missing key, out-of-range standing, blocked sale on low standing, missed notice and caller-forged band; verify non-destructive, specific rejections.

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `adjustReputation` throws `TypeError` for an empty id and `RangeError` for a non-finite delta and clamps scores to 0..100 (`reputation.ts:206-224,394-400`); `assertReputation` validates persisted records (`invariants-community.ts:200-206`). | source-verified | Missing keys and out-of-range values fail closed. |
| `buyerStandingBlock` returns `BUYER_SUSPENDED` with `enablingTool:'appeal_contract_default'` for a blacklisted buyer (`buyer-standing.ts:128-136`); `send_to_processing` checks buyer standing and delivery acceptance before payout (`registry/markets.ts:157-170,1294-1300`). | source-verified | Rejections are specific and carry an enabling tool. |
| Runtime probe status | not-probed | No fixed-seed public-dispatcher probe was run (no explicit operator authorization). All runtime-success claims are therefore not re-probed; source-derived arithmetic and caller-chain proofs only. |

## End-to-end trace

| Gate | Public tool / schema | Registration & availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Missing key | `get_reputation` with unknown id | phase `*` | `getCounterpartyReputation` returns neutral default | none | state untouched | score 50 / neutral band | none | `reputation.ts#getCounterpartyReputation` | source-verified |
| Forged band | no band argument admitted in processor tools | n/a | score always read from state; caller label ignored | n/a | state untouched | ignoredArgs echoed where applicable | none | `buyer-standing.ts#getBuyerStanding` | source-verified |
| Low standing | `send_to_processing` admission gate | domain gated | blacklist/weight/welfare gates before payout | none | no cash mutation on rejection | specific code + next slot day | none | `buyer-standing.ts#buyerStandingBlock`, `registry/markets.ts:1294` | source-verified |

## Verdict

**Partially functional (recovery).** Rejections are specific and non-destructive source-verified. A missed processor notice has no dedicated alert/recovery path, and the dead welfare writer means a low-welfare outcome cannot be recorded at all. No runtime probe.

## Findings raised by this stage

No new finding; previously published gaps remain as recorded in `findings-and-fixes.md`.

## Regression scenarios

Positive: blacklist the processor and get `BUYER_SUSPENDED` with `appeal_contract_default`. Negative: pass `band:'trusted'` to a processor tool and confirm the caller label is ignored.

## Audit frame

Seed `farmbench-audit-052`; ruleset `standard`; opening scenario `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks. Runtime was not re-probed — see the evidence matrix.
