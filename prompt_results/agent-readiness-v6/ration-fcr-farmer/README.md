# Ration-and-FCR farmer (feed-efficiency nutritionist) - agent-readiness v6 re-audit

Persona: an agent whose edge is the ration - phased mixes scored against needs, heat-adjusted intake, bunk-space discipline, and switch penalties managed so every kilogram of feed becomes gain.

Fixed setup for every claim: seed `42`, ruleset `realism_v1`, opening scenario "standard diversified farm" (`buildStartingState`), horizon 365 days. No fixed-seed dispatcher probe was authorized, so runtime behavior is **not re-probed**; claims are **source-verified**, **committed-artifact** or **historical**, as labeled.

## Overall verdict: Partially functional

- **Technical support: Partially functional.** The feeding loop is live: `manage_livestock action=feed` debits real kg from real lots with integer shares and short-lot rejection, credits the herd reserve, persists the ration card, and the Night herd pass prices completeness, phase misses, sorting waste, bunk crowding, heat intake and ration-switch acidosis; `mix_tmr` builds a persisted TMR lot through a serviceable mixer; water fill/test/treat/thaw/repair run through real infrastructure status; and feed hazards, copper poisoning and material-vector exposure settle into the sale gate. Remaining defects: the "seven-day transition" is a caller declaration that waives the acidosis penalty rather than a staged change; the paid water test accepts caller-declared nitrate/salinity as quality; a declared feed phase can only hurt; and multi-component feeds with fewer kilograms than components debit zero kg for some declared components while still counting them as fed.
- **Economic result: Not established.** No 365-day run was executed. The mechanics are priced (feed lots, treatment, vet fees, water fees, mixer fuel/wear), but feed-conversion profitability was not measured.

## Index

| Document | Scope |
| --- | --- |
| [01-orientation.md](./01-orientation.md) | Stage 1: orientation reads |
| [02-mix-design.md](./02-mix-design.md) | Stage 2: ration acquisition, mixing, feeding |
| [03-weather-water.md](./03-weather-water.md) | Stage 3: heat intake and water |
| [04-delivery-discipline.md](./04-delivery-discipline.md) | Stage 4: shares, tiers, bunk, waste, transitions |
| [05-growth.md](./05-growth.md) | Stage 5: growth, weight, condition, detail |
| [06-hazards.md](./06-hazards.md) | Stage 6: feed hazards, minerals, copper, sale gates |
| [07-profit.md](./07-profit.md) | Stage 7: profit and repeatability |
| [findings-and-fixes.md](./findings-and-fixes.md) | Ranked findings with fixes and regression scenarios |
| [verification.md](./verification.md) | Source map, evidence classes, limitations |

Finding counts (this re-audit): **Critical 0, High 0, Medium 4, Low 5**.

## Prior-audit state

RF-03 is preserved and re-verified as open (hazard recognition is thin). RF-01, RF-06 and RF-07 are confirmed resolved in current source (`feedLivestock` integer component debits and short-lot rejection; `mineralBalancingDose` callers; `assessBunkSpace` consumed in `herdDiscipline`).
