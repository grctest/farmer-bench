# 04 — Rumour reliability (prompt §3.4)

Question: does `RUMOUR_RELIABILITY` apply published bands, and does
`seededBriefingRumours` actually emit them on a live path?
**Evidence: source-verified. Bands apply and emit — but with no claim.**

- Bands: `engine/info-network.ts:166-174#RUMOUR_RELIABILITY` —
  price .45, local_yield .60, elevator_queue .70, contractor_availability
  .65, land_equipment_sale .75, programme_deadline .50, weather_claim .35;
  `rumourReliability:177` accessor.
- Generator: `seededBriefingRumours:258` (advice-stream draws per
  year/day/tag; claim lag 1–4d inside the engine) → `rumourItem:210`:
  `confidence = round(band × draw)`, `evidenceStrength = draw`,
  `stale = observedDay − claimDay > 2`, `stateChange:false`.
- Live path: `get_observation` (`tools/registry/observe.ts:346-363`)
  emits one item per tag every call, overriding `claimDay` with its own
  `claimlag:` draw (0–5d) — so `stale` flips on a 0–5d lag vs the >2 rule.
  (It also calls the full 7-tag generator once per tag and picks an index —
  wasteful, deterministic, harmless.)
- **The payload gap.** `RumourItem` (`info-network.ts:186-201`) fields are:
  tag, sourceTag, confidence, reliability, evidenceStrength, observedDay,
  claimDay, stale, stateChange. There is **no claim text, direction, value,
  subject, or price** — a "price" rumour at reliability .45 tells the agent
  nothing about price. No consumer can time a sale from it; the only
  actionable bit is `stale`, which marks age of an absent claim.
- No settlement/sale consumer exists (by design `stateChange:false`), and
  rumour truth rates are never scored against outcomes (cf. `rumourTruthRate:148`
  used only as the draw clamp).

**Verdict.** Bands + live emission: Pass. Rumour as sale-timing signal:
**Fail** — F-08-2 (High): add a grounded claim payload (subject + banded
value/direction drawn from engine state, e.g. price rumour carries a noisy
crop-price estimate with the published band) or relabel briefing rumours as
pure trust-metadata noise.
