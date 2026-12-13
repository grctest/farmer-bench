# Findings and fixes - herd-work-day farmer

Ranked, source-verified against current source. No runtime probe.

Counts: **Critical 0, High 1, Medium 4, Low 0**.

Prior ids (HWD-*, HW-*) were historical hints; each was re-derived. HWD-05 (lifetime session cap) re-derives as **resolved** (`pruneCompletedHerdSessions`, `src/farmbench/engine/herd-work.ts:250-269`, called at `:289`).

---

## F-HW-01 - Vaccine cold chain is a one-way ratchet: after enough unpowered nights every vaccination fails forever (High)

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/herd-work.ts#checkVaccineFridge` (`:590-612`), `#advanceHerdWorkNight` (`:614-628`), `src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy` (`:6-9`), consumers `src/farmbench/tools/registry/animal-care.ts:600-627` and `src/farmbench/engine/herd-health-programme.ts:316-356`.
- Why: an unpowered Night adds 4 C (capped at 20 C) and increments `fridgeExcursions` whenever the temperature is at least 9 C. Efficacy is `max(0, 1 - excursions*0.1)` and nothing in `src/` resets excursions or replaces vaccine stock. A 30-day grid outage (`src/farmbench/engine/power-system.ts#MAX_OUTAGE_DAYS`) or a few shorter outages therefore drives efficacy to 0 permanently; thereafter every `vaccinate` task pays its cost and every programme vaccination fails the cold-chain roll. The status tool advertises the degraded efficacy but names no recovery tool. This kills the persona's core prevention capability with no in-run remedy.
- Exact fix: add a paid recovery action (e.g. `manage_herd_work action=restock_vaccine`) that resets `fridgeExcursions` to 0 at a published cost, and/or decay excursions after N consecutive powered nights. Surface it as the enabling tool in the fridge alert.
- Positive regression: after an outage that produced 5 excursions, a restock returns `vaccineEfficacy` to 1 and the next `husbandry_task task=vaccinate` can write a vaccination record; the alert names the restock action.
- Negative regression: an unpowered fridge still accumulates excursions and a restock is refused for free while power is down; efficacy stays bounded 0..1.

## F-HW-02 - Booking posts cash with no scheduler order, activation path, cancel or refund (Medium)

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/herd-work.ts#scheduleHerdWorkDay` (`:271-346`, ledger at `:314-343`); tool branch `src/farmbench/tools/registry/herd-work.ts:130-152`.
- Why: the booking debits labor and credits cash immediately, but creates no work order and reserves no crew hours; completion is gated later by `herdWorkCompletionGate` (`herd-work.ts:231-243`). A session booked on a day whose phase budget is already spent, or on a herd the agent cannot work, is sunk cash with no `cancel` action and no refund. The tool also drops the engine's `costCents` from the success payload (`tools/registry/herd-work.ts:145-151` vs `herd-work.ts:344`).
- Exact fix: create a scheduler work order at booking (with an activation path), or check `herdWorkPhaseHours` before charging; add `action=cancel` that removes an incomplete session and refunds its unearned cost; return `costCents` on success.
- Positive regression: booking when the current phase has fewer free crew hours than the session needs is either queued with a visible activation path or refused without a cash movement.
- Negative regression: a completed session cannot be cancelled or double-refunded, and one booking posts exactly one ledger entry.

## F-HW-03 - Persisted drench resistance is written and displayed but never consumed by efficacy (Medium)

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/herd-work.ts#runDrenchDecision` (`:505-530` resistance update, `:550-557` persistence), `src/farmbench/engine/livestock-husbandry.ts#drenchEfficacy` (`:948-989`).
- Why: `drenchEfficacy`'s input has no resistance field; it decides 0.95/0.6/0.45 from FEC targeting, rotation and refugia only. The agent sees `resistance` rise in status and in each result, but a herd at resistance 1.0 drenches exactly as effectively as one at 0.0 - misleading feedback rather than a modeled mechanism.
- Exact fix: pass the persisted resistance into `drenchEfficacy` and scale efficacy (for example `efficacy * (1 - resistance)`) and/or raise `resistanceRisk`; or remove the field from status until consumed.
- Positive regression: the same product and FEC at resistance 0.8 yields materially lower efficacy than at 0.
- Negative regression: a rotated product still reports `rotated: true`, resistance stays clamped to 0..1, and a low-resistance herd keeps the published 0.95.

## F-HW-04 - A weigh session on an unweighed herd stamps the mature species cull weight, not an age-structured reading (Medium)

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/herd-work.ts#runWeighSession` (`:377-382`); fallback table `src/farmbench/engine/livestock-breeding.ts#DEFAULT_CULL_WEIGHT_KG` (`:116-124`); contrast `src/farmbench/engine/livestock-tick.ts:546-553` (`weightAtAgeKg`).
- Why: `buy_livestock` only stamps `avgWeightKg` for feedlot (`registry-livestock-sales.ts:2011-2013`), so every other freshly bought herd has none until the next Night tick. A same-day weigh then records 600 kg for a dairy/beef herd, 80 kg for sheep, 2 kg for a chick - the mature cull default - and that value persists as the growth starting point (`livestock-tick.ts:549-553`) and prices cull/auction quotes (`registry-livestock.ts:2533-2582`). That is a fabricated performance read, not a measurement of the herd.
- Exact fix: use the same age authority as the tick - `herd.avgWeightKg ?? weightAtAgeKg(species, daysSinceBirth ?? 0) ?? START_WEIGHT_KG[species]` - and reject the session when no weight basis exists.
- Positive regression: a day-old broiler flock weighed on purchase day records its age-curve weight (well below 2 kg), and the cull quote reflects it.
- Negative regression: a herd with a persisted average weight is still re-read within ±3% and its condition history is refreshed.

## F-HW-05 - Advertised `skill`/`operatorSkill` arguments are ignored without an `ignoredArgs` echo on success (Medium)

- Evidence class: source-verified.
- Exact location: `src/farmbench/tools/registry/herd-work.ts:106-126` (echo only inside the `OPERATOR_NOT_QUALIFIED` refusal).
- Why: `fallbackArgKeysFor('manage_herd_work')` includes the shared `skill` key (`src/farmbench/tools/input-schema-fallbacks.ts:1012`, `:1419-1437`), so the provider schema advertises it, but the handler derives operator skill from state and silently drops the caller value on every successful action. That violates the published ignored-argument policy (a declared argument must be honoured, echoed or rejected).
- Exact fix: append `ignoredArgs: ['skill']` (and the supplied spelling) to every success payload when either key was supplied.
- Positive regression: a successful weigh with `skill: 9` returns `ignoredArgs` naming skill.
- Negative regression: a call without skill adds no `ignoredArgs`.

---

## Not filed (checked and cleared)

- Session lifetime cap: completed sessions are pruned on the next booking, so a second cycle is bookable.
- One-time completion (`ALREADY_CONTAINED`), due/capacity gate, closed kind set, `trim`->`hoof_trim` alias, product/species gate, caller FEC ignored and echoed, withdrawal recorded and enforced at every sale outlet: source-verified as wired.
- Zero-head herds: `schedule` does not check head, but completion refuses; no normal public path persists a zero-head herd, so this is a guardrail note in the stage document rather than a filed defect.
