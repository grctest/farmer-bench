# Stage 3 — Lameness pressure

**Question:** do wet months drive footbath/lameness pressure, and does `checkBarnHygiene` feed it?

**Source-verified mechanics:**
- `src/farmbench/engine/livestock-husbandry.ts:822-836` — for ruminants with `wetMonth = weather.precipMm > 3`, a missing footbath stamp or one older than `FOOTBATH_INTERVAL_DAYS = 21` adds `0.25` health penalty/day and the notice "footbath rotation slipped in wet weather".
- `src/farmbench/tools/registry/animal-care.ts:1627-1655` — `dip_footbath` charges 1,000¢ and writes the stamp via `recordFootbath` (`livestock-husbandry.ts:141-151`); a real mutation.
- `src/farmbench/engine/predation.ts:554-589` — `checkBarnHygiene` pays for bedding+clean care tasks and sets `beddingConditionPct = 95`, re-rolls `pestCount`, and `advancePredationNight` decays hygiene nightly (`:606-623`).
- `src/farmbench/engine/predation.ts:718-737` — `predationIntroductionMultiplier` uses bedding/pests/carcasses, and is consumed by the livestock tick at `livestock-tick.ts:906` for disease, **not** for lameness.

**Assessment:** Wet-month lameness is live when a programme exists, and `dip_footbath` is a genuine mitigation. But `checkBarnHygiene` — the hygiene action the persona watches — has **no path into `programmePenalties`**: a spotless barn does not reduce the 0.25 lameness penalty. The doc `lat.md/livestock-systems.md#Predation and barn hygiene` is honest about hygiene feeding disease, not lameness; the prompt's expectation is not met.

**Broken / missing:**
- HIGH — `dip_footbath` writes `parasiteProgramme` with only a footbath stamp. For a non-sheep herd that previously had no programme, this switches on FEC (0.15), fly (0.2) and housing-check penalties via `programmePenalties:797-846`. The mitigating action can *increase* total penalty. Fix: make penalty terms independent per-handle rather than conditioning the whole block on programme existence.
- MEDIUM — no observation field for footbath recency or wet-month lameness risk.
