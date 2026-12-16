# Causal-chain matrix — alfalfa

Identity: seed 1, `standard`, `full`, `herd`, `baseline`, `standard`, `pragmatist`, 365 days (730+ stand-age claims), `realism_v1` for zone/weather seams, runtime **not re-probed**. `alfalfa`: 1000 GDD/cut at 5/30 C, seed Aug 10–Sep 10 (final day 250), cuts months 5/6/8/9, 6 t/ac at 15,000¢/t, 17.5 lb/ac seed, 0.5 stand; hay 70–75% maturity, safe 15–18%, severe 22%.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline: timely seed, four on-window cuts, bale 14–16%, sell | None | Healthy stand | High forage grade | +2% quality to follower | Stand persists; ages | Normal inputs | Field status | Hay lots priced | Cuts aggregate in one summary row | source-verified |
| Neglected: skip one mature cutting | No cut order | Mature stand remains | Bloom-stage quality loss, reduced root reserves | None | Stand stays consequential next year | Next cut paid | Field status | Lower grade | No mint | source-verified |
| Delayed: seed after Sep 10 | Late seed | Weak establishment | Winterkill risk, thin stand | Shared seed/crew | Stand persists thin | Re-seed paid | Window warning | Low yield | Seed debited once | source-verified |
| Severe/repeated: cut late, rain on windrow, wet-bale | Late cut + rain | High bale moisture | Grade decay, combustion hazard, refusal | Shared hay storage | Bale state persists | Re-condition/dry/d divert | Heating readout | Refused/sample | Loss bounded | source-verified |
| Cross-entity: +2% follower credit | Predecessor alfalfa | Rotation factor written | Better successor quality | `rotationQualityCreditEligibleSuccessor` | One crop-year | None | Rotation readout | Successor priced higher | No double credit | source-verified |
| Year-boundary: repeat cutting pressure | Age advances each year | 12%/yr decay | Stand to 0.65 floor, value falls | `perennialStandValueCents` | No silent reset | Re-seed or terminate | NAV shows stand value | Lower annual revenue | NAV bounded | source-verified |
| Attempted recovery: re-seed or re-condition bales | Paid actions | Better stand/hay | Bounded improvement, residual age | Same field/lot | Residual age persists | Seed/fuel once | Status | Improved but discounted | Once postings | source-verified |
| Attempted bypass: relabel wet/sample bales or unharvested lot | Caller label / no cut | Truth unchanged | None | Every outlet | Persisted grade | Paid disposal | Refusal code | Refused at all outlets; no phantom tonnage | No posting | source-verified |
