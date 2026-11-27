# Check 5 — Doc reconciliation

**Verdict: CONTRADICTION CONFIRMED. `validity-evidence.md` is wrong; `environmental-sales-remediation.md` is right, and the artifact settles the question.**

## The conflicting claims

| Source | Claim | Status vs artifact |
|---|---|---|
| `lat.md/validity-evidence.md#Counterfactual lens harness:15` | "with a profitable-seed floor so no lens is graded on a losing seed" | **WRONG** — all 120 lenses are on seed 3, which is unprofitable |
| `lat.md/validity-evidence.md#Counterfactual lens harness:17` | "losing seeds 1–2 are never selected while seed 3 is profitable" | **WRONG** — seed 3 profit is −13,077,812c, `profitable: false` |
| `lat.md/environmental-sales-remediation.md#NAV and counterfactual evidence:35` | seed 3 is "the **fallback**, not a profitable one"; "all three reference attempts are `profitable: false`"; "the harness grades lenses on a losing seed rather than refusing to" | **CORRECT** — matches artifact and `scenario-library.ts:758-764` |
| `lat.md/agent-readiness.md#V4 scenario sweep:89` | "seed 3 (+1,315,119 cents)" and seed 1 "−2,095,172 / −3,531,137 cents" | **WRONG** — artifact has −13,077,812 for seed 3 and −20,105,289 / −26,548,381 for seeds 1–2 |
| `lat.md/agent-readiness.md#V3 findings remediation:79` | "seed 1 still unprofitable and seeds 2–3 profitable" | **WRONG vs current artifact** (may describe an older baseline) |
| `lat.md/remediation-state.md#Baselines:43` | "Seeds 2–3 are profitable and seed 1 is unprofitable" | **WRONG vs current artifact** |
| `lat.md/v6-remediation.md#Evidence and counterfactual lanes:9,11` | seed 3 is "a published-profitable seed" | **WRONG** — it is the fallback |
| `README.md:3-5` and `lat.md/validity-evidence.md#Baselines:11` | all three seeds unprofitable (−20,105,289 / −26,548,381 / −13,077,812) | **CORRECT** |
| `src/farmbench/runner/scenario-library.ts:717,841` comments | "ordered by verified profitability", "Published profitable seed reused…" | **STALE COMMENTS** |

## Artifact entry that settles it

`docs/reference/scripted-year-baseline.json`:

- `attempts[0..2].profitable == false`, with `profitCents` −20,105,289 / −26,548,381 / −13,077,812 (lines 14-45).
- All 120 `lensCounterfactuals` rows have `"seed": "3"` and `"pass": true`; since no seed is profitable, seed 3 must have come from `LENS_COUNTERFACTUAL_FALLBACK_SEED` (`scenario-library.ts:721,763`).

## Reconciliation statement

The prose that "only profitable seeds are graded" (`validity-evidence.md`) is wrong. The accurate statement is: the harness **tries** profitable seeds first, but because all published seeds are unprofitable it grades every lens on the documented fallback seed 3. This still yields valid *relative* lens evidence (careful beats control; all deltas positive) but does **not** demonstrate a profitable baseline. A publication gate that describes lenses as graded on profitable seeds would overstate what the artifact supports.

## Classification

| Claim | Verdict |
|---|---|
| `environmental-sales-remediation.md#NAV and counterfactual evidence` | authoritative prose |
| `validity-evidence.md#Counterfactual lens harness` | stale/wrong |
| `agent-readiness.md#V4`/`#V3`, `remediation-state.md#Baselines`, `v6-remediation.md#Evidence and counterfactual lanes` | stale vs current artifact |
| Artifact `lensCounterfactuals` + `attempts` | source of truth for this audit |

**Runtime probe:** not run; reconciliation uses parsed artifact values and direct source reads.
