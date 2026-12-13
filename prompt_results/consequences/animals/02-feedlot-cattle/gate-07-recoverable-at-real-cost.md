# Gate 7 - Recoverable at real cost

**Verdict: Pass.** Ration correction, water restore, thinning, manure removal, thermal mitigation, treatment and disposal are reachable, bounded and guarded against same-tick repeats.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `manage_livestock feed/water/treat/remove_manure/clean_incident/remediate_pen/shelter/microclimate`; `manage_herd_work`; `manage_predation action=check_hygiene`; `husbandry_task`; `manage_water` |
| Registration/availability predicate | Herd exists; cash/crew/skill; incident or manure must be present for paid recovery |
| Handler | `feedLivestock`, `treatLivestock`, `remediatePenLivestock`, `cleanIncidentLivestock`, `removeManureLivestock`, `checkBarnHygiene` |
| Engine mutation | Reserves, health, treatments, `predation.beddingConditionPct`, `manureKg`, fire/spill points |
| Scheduler/Night caller | Recovery is posted by the tool; the tick reads it on later Nights |
| Persisted state | Care stamps, `treatments`, `predation`, `manureKg`, incident residuals |
| Observation/alert | Alerts clear as state improves; withdrawal remains |
| Recovery action | See costs |
| Buyer/disposal gate | Withdrawal/quarantine remain until they lapse |
| Ledger/NAV settlement | Feed `feed`/`inventory`; treatment `veterinary`/`cash`; pen remediation 3,500 cents; incident cleanup per point |
| Exact source symbol | `applyPenRemediation` (`livestock-husbandry.ts:2174`), `PEN_REMEDIATION_FEE_CENTS = 3_500` (`:2161`), `cleanIncidentLivestock`/`remediatePenLivestock` (`registry-livestock.ts`), `manureHandlingEconomics` (`grazing.ts:769`) |
| Evidence class | source-verified |

## Recovery economics

| Action | Cost | Effect | Once-only |
|---|---|---|---|
| Correct ration / `feed` | inventory-backed | Raises output multiplier; switch penalty fades over `RATION_TRANSITION_DAYS` | Care stamp per tick/day |
| Water haul / `heat_paddock_water` | labour + source gate | Restores drinkable share | Per tick |
| Thin pen / `sell` | sale gate, possible discount | Reduces density; welfare space score recovers | Head removed once |
| `remove_manure` | handling economics | Clears stored manure kg | Requires `manureKg > 0` |
| `remediate_pen` | 3,500 cents | Restores bedding condition to 95 | Per action |
| `checkBarnHygiene` (predation) | published cost | Restores bedding to 95, re-rolls pests | Requires registration |
| Ventilation (`microclimate`) | published | Up to 60% ammonia relief | Per phase |
| `treat` | product-dependent | Clears mastitis only at a curing dose; posts withdrawal | Append-only record |
| `husbandry_task dispose` | 2,500 cents | Clears deadstock gate by pairing death movement | `pairedDisposalClear` |

Residual damage persists: treatment and procedure records are append-only, condition and BCS history stay, and recovery health is suppressed while a penalty is active (`livestock.ts:306-314`).
