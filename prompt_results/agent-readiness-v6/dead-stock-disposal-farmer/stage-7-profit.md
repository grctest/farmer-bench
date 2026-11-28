# Stage 7 — Profit (Not verifiable)

Disposal charges and fines are real in source, but persona profitability needs an authorized counterfactual.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Settled | Pass | source-verified | renderer/compost costs, flat late fine and Night compounding all post balanced ledger entries |
| Durable | Pass | source-verified | `assertWasteState`, `assertStateInvariants` bound notices/ledger; next-tick persistence |
| Economical | Not verifiable | committed-artifact | lens 47 `47-deadstock-versus-cull-farmer` (metric nav, seed 3, delta 605000) exists in the published baseline; `README.md:3` seeds 1–3 unprofitable |

## Trace

Prompt disposal avoids the 15k flat fine and, under `realism_v1`, the compounding ladder; compost is cheaper than renderer but needs a hot pile. A committed lens shows a positive careful-vs-control NAV delta, but it is dated evidence, not a current-source runtime proof, and it is not the exact prompt-vs-late discipline of this persona (DS-05).

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Disposal costs settle | source-verified | `animal-care.ts:643-676`, `predation.ts#chooseDisposalMethod:533` |
| Committed lens exists | committed-artifact | `docs/reference/scripted-year-baseline.json#lensCounterfactuals` lens 47 |

Finding DS-05 (low). No runtime probe.
