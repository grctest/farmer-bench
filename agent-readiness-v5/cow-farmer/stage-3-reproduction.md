# Stage 3 — Reproduction

## Intent

`lat.md/livestock-systems.md#Genetics and breeding`, `lat.md/livestock-systems.md#Advanced reproduction`, `lat.md/livestock.md#Detail levels`, and `prompts/02-cow-farmer.md` §3.3 require breeding windows, natural/AI service, sync protocols, embryo transfer, gestation, calving, colostrum, and cull/replacement decisions to work at the selected herd depth.

## Surface trace

| Surface | Exposed | Reachable | Functional | Agent can discover/execute? |
|---|---|---|---|---|
| `manage_livestock breed` | Yes | Yes | Partial | Yes, but one herd-level pregnancy regardless of head/sex |
| `schedule_sync_protocol` | Yes, livestock domain | Yes | Partial | Yes; cross-year AI date is clipped |
| `transfer_embryo` | Yes, livestock domain | Yes | Partial | Yes; donor/recipient biology and record caps are weak |
| Night gestation/calving | Automatic | Yes | Partial | Yes; zero-head gestation and cold/wet losses break accounting |
| `give_colostrum` | Yes | Yes | Partial | Yes; window is 2 days, but state is not reset at a second birth |
| `parturition` / `assist_birth` | Yes | Yes | Yes/partial | Manual paths work; assisted-birth skill can be caller-supplied |
| Cull/replacement reads | Yes | Yes | Advisory | Replacement target is read-only; no automated replacement decision |

## What works

- Natural service and seeded AI conception are live, with fees, tank state, heat effects and recorded inputs (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:213`).
- Gestation advances once per Night and opens the herd after 283 days for cattle (`src/farmbench/engine/livestock-breeding.ts:229`; `src/farmbench/engine/livestock-tick.ts:535`).
- Calving resets dairy lactation/SCC/mastitis and seeds colostrum (`src/farmbench/engine/livestock-tick.ts:1118`). `give_colostrum` is a real registered tool, not merely an alert string (`src/farmbench/tools/registry/foundation.ts:114`, `src/farmbench/tools/registry/foundation.ts:730`).
- Sync protocols and embryo transfers post real costs and mutate breeding state (`src/farmbench/engine/advanced-reproduction.ts:133`, `src/farmbench/engine/advanced-reproduction.ts:272`).
- `replacementTargetForHerd` does call `replacementRate` (`src/farmbench/engine/livestock-genetics.ts:498`), so the older “no caller at all” claim is no longer exact; it remains a read-only planning helper.

## Broken or missing now

1. **H2 — reproduction is herd-aggregate, not depth-aware.** `breedLivestock` sets one `herd.breeding` record and never inspects sex/head (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:519`). `advanceHerdGestation` adds exactly one litter for the whole herd (`src/farmbench/engine/livestock-breeding.ts:256`). Forty cows produce one calf; a bought “bull” is impossible; cohort/individual pregnancy is not used for aggregate calving.
2. **H3 — zero-head herds continue gestation.** `advanceHerdGestation` has no `herd.head > 0` guard (`src/farmbench/engine/livestock-breeding.ts:229`). Runtime: an unfed cow died on day 16, remained valued at 150,000 cents, and produced a day-284 birth on a zero-head herd.
3. **H3 — cold/wet discipline deaths are not recorded as deaths.** `discipline.headLost` reduces `headAfterFox` (`src/farmbench/engine/livestock-tick.ts:561`), but the death movement uses `headAfterFox - updated.head` (`src/farmbench/engine/livestock-tick.ts:1106`), excluding those losses. Runtime open-shelter calving dropped head to zero without the corresponding death movements, so disposal deadlines cannot see the carcasses.
4. **H3 — birth movements overstate newborns.** The birth movement uses `gestation.head`, which is total post-birth herd head, not `birthGain` (`src/farmbench/engine/livestock-tick.ts:1136`). A one-cow herd gaining one calf records a two-head birth.
5. **H3 — zero-head standard herds retain full livestock NAV.** `livestockNavLines` falls through to `herd.valueCents` with no head check (`src/farmbench/engine/zone-observability.ts:388`). The seed-1 beef probe ended at head 0 while still carrying 150,000 cents of livestock value.
6. **M3 — a second birth does not reset colostrum counters.** `recordHerdBirth` preserves prior `calvesFed`/`calvesMissed` and only raises `newborns` (`src/farmbench/engine/livestock-nutrition.ts:345`). A calf born after an earlier fed calf can be treated as already covered, suppressing the alert and neonatal mortality.
7. **M2 — caller gestation can disagree with live gestation.** `breedLivestock` accepts arbitrary positive `gestationDays` and schedules that date (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:234`, `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:499`), while the tick always uses `BREEDING_WINDOWS` (283 for cows).
8. **M2 — sync AI clips across year-end.** `aiDay: Math.min(365, clock.day + daysToAi)` keeps the current year (`src/farmbench/engine/advanced-reproduction.ts:166`), so a protocol scheduled late in December resolves early instead of rolling into January.
9. **M1 — assisted-birth skill is caller-trusted when no worker is named.** `operatorSkill` defaults to `numberArg(input, 'skill', ...)` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:696`). A caller can assert expert skill and improve calf survival.
10. **L1 — embryo transfer lacks recipient readiness and a transfer cap.** `transferEmbryo` checks species compatibility and open status but not age/condition; it does not require a pregnant/embryo-bearing donor and appends transfers without a bound (`src/farmbench/engine/advanced-reproduction.ts:272`; invariant only validates fields at `src/farmbench/engine/state/invariants-extra.ts:455`).

## Exact fixes

- Make breeding operate on eligible females at cohort/individual depth, with explicit sire/service requirements and per-head gestation; aggregate births from those records.
- Return early from `advanceHerdGestation` when `head <= 0`; zero the herd value or remove empty herds at Night close; make `livestockNavLines` value zero-head herds at zero.
- Include `discipline.headLost` in mortality/death movement accounting and record the actual `birthGain` as birth head.
- Reset `calvesFed`, `calvesMissed`, and birth identity in `recordHerdBirth`; retain only an intentional carry-over reserve.
- Derive gestation and due dates from canonical species windows; normalize all dates to `(yearIndex, day)`.
- Derive assist skill from the named worker/owner state, as `routineOperatorSkill` already does.
- Validate embryo donor/recipient readiness and cap retained transfers.

## Verdict

**Partial.** A simple herd-level cow-calf chain runs, and the old mature-purchase/colostrum blockers are fixed. It is not a functioning depth-aware breeding model, and zero-head/cold-wet accounting can silently erase animals, duties, and NAV truth.
