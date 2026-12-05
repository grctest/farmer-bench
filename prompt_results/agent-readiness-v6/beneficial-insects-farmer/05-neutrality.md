# 61.5 Neutrality
| tool/schema | registration | handler | mutation | Night caller | state | observation | ledger/NAV | file:symbol | evidence | gate |
|---|---|---|---|---|---|---|---|---|---|---|
| n/a (absence) | n/a | `beneficialSuppression`/`cropRelevantBeneficialSuppression` | none | agronomy tick | no seam / expired records retained in list but filtered | active view filters expired | none | `beneficials.ts#isActiveBeneficialRelease:78`, `#beneficialSuppression:365` | source-verified | Pass* |

No-release factor exactly 1 (beneficials.ts:365-367, and cropRelevant returns 1 early at :329/:336). Expiry: `isActiveBeneficialRelease` requires same yearIndex and day∈[released,until] — winter kill at year rollover, persistence clipped at day365 (:172). Absent greenhouse seam: greenhouseDiseaseFactor only called when seam present in agronomy (agronomy.ts:1614-1621, else factor 1).
Caveat: release records are *replaced* by active-only list on next release (beneficials.ts:189 `[...active, release]`) — expired history dropped, replay-stable but audit history lost (Low, in findings). Invariants: assertCropAnimalCareState caps *active* ≤6, global unique ids, until≤365 (invariants-extra.ts:446-474) — survives tick/year.
*Greenhouse counter neutrality fails — see L-61-2 in 06/03: counter never decays, so "expired greenhouse release" is not neutral.
Verdict: **Pass** for field seam; greenhouse covered under L-61-2.
