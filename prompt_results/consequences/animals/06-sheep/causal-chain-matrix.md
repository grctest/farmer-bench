# Causal-chain matrix — sheep

Seed 1 / standard / full / herd / baseline / standard / pragmatist / 365d (730d for memory).
Runtime not re-probed. `S` = source-verified, `D` = committed-artifact, `N` = not verified.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | Graze/rest on schedule, hoof+parasite checks, sheep-mineral | paddock take, rest clock | parasite load stays low | n/a | paddock/herd state | chore costs 1600/1800c | quiet alerts | grade A clip/carcass | wool lot `WOOL-<year>-<herd>` | S |
| Neglected | Skip rest and parasite_check | `parasiteLoad += 0.05*days` (:301) | no decay without rest (`0.95^days`) | flock via paddock | paddock parasiteLoad | rest days (free), parasite_check 1800c | chore alert | lower health → grade | none | S |
| Delayed | Overgraze repeatedly | residual <8 cm → ceiling ×0.9 (:288-291) | thinner pasture, lower intake | neighbouring paddocks via rotation | degraded `forageCeilingKgHa` | extra rest recovers 2%/day (:97-110) | overgraze flag | no output | none | S |
| Severe/repeated | Cattle `mineral-mix` dosed to sheep | copper dose stamps | copper toxicity, mortality 0.2 share (:94) | herd-wide | stamps (cap 16, :113) | stop mineral, wait 28d withdrawal (:98) | copper disclosure | sale blocked 28d | attribution capped at 100 head (:111) | S for constants; N for caller |
| Cross-entity | Predator pressure, no guardians | kill/injury events (predation.ts, D) | fewer saleable lambs | other herds via guardian sharing | predation history | assign guardian, controls | predation alerts | lamb count falls | removal via `removeHeadAndValue` | D/N |
| Year-boundary | Leave unshorn through rollover | no clip this year | carry-over; next year can shear again | n/a | `woolLastShearYearIndex` | shear next year | none | no fresh-wool mint | year-keyed lot id | S |
| Recovery | Treat/cull early, shear on time | stamps update | bounded gain | n/a | history retained | real cost | alerts clear | valid next clip | once-per-year shear | S/D |
| Bypass: relabel | Try to resell dirty clip as premium | sale reads stamped lot grade | n/a | n/a | lot grade persists | n/a | n/a | **no re-grade path** | not verified at sale tool | S/N |
| Bypass: another buyer | Sell cull through auction | `auctionSale` (:677) | n/a | n/a | n/a | n/a | n/a | same gate assumed | not verified | N |
