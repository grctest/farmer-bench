# Findings and fixes - tmr-ration

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| TMR-01 | Medium | Caller `transitionDays` evades the switch penalty. | Derive transition days from persisted ration history in `rationSwitchPenalty`. | Positive: a caller value is ignored. Negative: a real switch still costs. |
| TMR-02 | Medium | A component-fed TMR still scores as a 0.75 substitute. | Score completeness from actual components; only a missing component should discount. | Positive: a complete mix scores 1.0. Negative: an incomplete one stays below. |
| TMR-05 | Low | Top-dress stamp is not persisted. | Persist the top-dress record on the herd. | Positive: the readout shows it. Negative: no double charge. |
| TMR-06 | Low | Milk fat/protein remain advisory-only. | Feed them into component pricing or label them advisory. | Positive: one label authority. Negative: no hidden premium. |
| TMR-07 | Low | Economics not evidenced. | Add a TMR-vs-single-feed lens. | Positive: TMR pays at high production. Negative: it does not for a dry herd. |

## Not re-reported (resolved in current source)
`evaluateRation` reads the persisted wagon-mix list; completeness scales gain/milk volume; a label-only TMR is a 0.75 substitute; feed lots are uniquely identified and consumed at most once.
