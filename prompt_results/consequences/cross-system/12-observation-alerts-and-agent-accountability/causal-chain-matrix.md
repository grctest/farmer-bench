# Causal-chain matrix - observation, alerts and agent accountability

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | none | full observability | n/a | n/a | snapshot verified | n/a | normal | parity | invariants | source-verified |
| Neglected action | skip care/service | persisted damage | worsening severity | entity -> buyer | stamps persist | paid action | alert with enabling tool | gate blocks on real cause | cost once | source-verified |
| Delayed action | act after deadline | deadline passed | penalty/fine | liability | marker persists | comply | named deadline | n/a | posts once | source-verified |
| Severe/repeated | compound failures | multiple alerts | ranked slice keeps critical | many entities | ids dedupe | multiple recoveries | severity ordering | gates refuse | each posts once | source-verified |
| Cross-entity | one failure spreads | target id in alert | target degrades | persisted ids | target state persists | per-target recovery | all affected ids named | each outlet consumes truth | per-target settlement | source-verified |
| Year-boundary | carry deadline across day 365 | notice has yearIndex | not read as current | next year | persists | resolve | no phantom | no reset | no duplicate post | source-verified |
| Recovery | act on enabling tool | bounded state gain | cost posts | entity | history retained | paid | tool resolves | gate clears only real cause | once | source-verified |
| Bypass truncation | busy day at reduced observability | trim steps run | critical alerts retained | prompt slice | window counters persist | read dropped ids | `droppedCriticalAlertIds` | n/a | no hidden drop | source-verified |
| Bypass forged tool | persist unregistered enabling tool | strict validation flags | install assertion fails closed | all notices | n/a | register real tool | `UNKNOWN_TOOL` | n/a | no dead hint | source-verified |
| Bypass advisory projection | use forecast as executed state | no mutation | n/a | n/a | n/a | wait for settlement | forecast labelled | n/a | projection excluded | source-verified |
| Duplicate notice | repeat same event | same stable id | dedup | inbox | one row | n/a | one notice | n/a | no double post | source-verified |
| Ignored warning | ignore alert | damage continues | larger liability | entity | persists | late recovery | alert already shown | same refusal | same settlement | source-verified |
