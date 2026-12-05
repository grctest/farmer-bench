# Stage 8 — Profit and repeatability

All claims **source-verified** except economics (**not verifiable**).

## Evidence matrix

| Gate | Public tool / schema | Registration & availability | Handler → engine → Night | Observation | Ledger/NAV/invariant | Evidence | Verdict |
|---|---|---|---|---|---|---|---|
| Settled (cash) | All legs post once: seed orders, owner/employed cut labour, cooler build/energy, grading (optional), sale labour, revenues | — | Ledger balanced-posting (`ledger.ts`); cash re-derived after postings | — | NAV: cash + generic inventory lots + structures (`scoring.ts:565-590,705-727`) | source-verified | Pass (accounting) |
| Effective (budget readout) | `get_flower_enterprise_budget` | — | Labour = employed postings only (`flower-enterprise.ts:600-609`); **owner fallback labour excluded** ⇒ shoestring margin overstated in the persona's own lens | Budget/observation (`576-693`) | Ledger correct; readout biased | source-verified | **Fail (readout)** M93-04 |
| Repeatable | Second low-input cycle: same establishment (stage 02); annual stand clears at final cut | — | Year-boundary counter reset loophole (92-F92-06) applies equally | — | — | source-verified | Partial |
| Durable | Across tick/year: decay ordinals absolute; graded spoilage one-time | — | Night callers verified (agronomy decay, postharvest spoilage, finance) | — | Invariants: cut ledger, graded lots, storage quality | source-verified | Partial |
| Economical | Source arithmetic: seed/acre 216k–360k¢ once; labour 32k–48k¢/ac/cut; cooler 400k¢ + ~1,100¢/day if required; revenue/cut = potential/cuts × 650–900¢ ×1.18 × grade factor. Whether no-input grade/yield penalty < saved spray/fert spend is a runtime quantity on provisional (estimate/low) catalogs | — | No seed run performed (not authorized); reference seeds 1–3 unprofitable committed artifact is a different driver (**committed-artifact**) | — | — | source + committed-artifact | **Not verifiable (econ)** |
| Guard paths | Refusals non-destructive (queue/no-sale/validation with state unchanged in traced handlers) | — | — | Codes specific except enabling-tool text | — | source-verified | Partial |

## Trace

Repeatability is mechanically present for the with-cooler variant; for the absent-cooler variant there is nothing to repeat (stage 06). The persona's profit lens itself is unreliable: the enterprise budget omits the very owner labour that defines this strategy, so even a successful run would misreport its margin through the published budget tool (ledger remains truth).

Findings: M93-01, M93-04. Overall stage: Partially functional (with cooler) / Not functional (as specified); econ separate: not verifiable.
