# Stage 5 — Nightly losses

This stage is the one that genuinely works: the Night pass executes a seeded predation draw, settles real head loss and injury, appends the death to the movement ledger so disposal clocks still see it, and publishes a notice. Disease introduction and event-driven egg/mortality effects also settle. The losses are modest and partly invisible to the agent, but they are not no-ops.

## What works

- `advancePredationNight(state, seed)` (`src/farmbench/engine/predation.ts:362-468`) is invoked on **every** Night tick through `runNightDomainPasses` (`labor-system.ts:537-559`, call at `:552`), which `createLaborSystem` calls for both owner-only (`:597-599`) and hired-labour (`:943`) farms. [[lat.md/simulation#Tick ordering]]
- A per-herd nightly pass (a) decays bedding/pests (`:375-388`), (b) stops when `events.length >= MAX_PREDATION_EVENTS = 24` (`:392`, `:100`), (c) computes `predationRisk` (`:395`) and rolls `bernoulli` on the dedicated stream (`:398-406`), (d) splits injury vs kill with `injuryP/killP` (`:408-419`), and (e) settles `kill = !injury && head > 0` as **one head removed** (`:420-421`, `:446`), `injury` as `healthPct − 5` (`:451`). This is real state mutation, not a notice.
- Deaths are written to the movement ledger via `appendHerdMovement(updated, { kind:'death', note:'predation:<id>', ... })` (`:439-445`), so existing dead-stock/disposal clocks see them, and a `PREDATION_EVENT` notice is appended with day/year/phase (`:457-466`). `assertPredationState` validates the resulting event/control shapes on the next tick (`invariants-livestock.ts:179-205`). [[lat.md/invariants#Livestock and community]]
- With opening values (60-head layer, no controls), nightly risk peaks near ~0.018–0.02, so an unguarded herd expects roughly 5–8 predation events per season; since injury is `injuryP/killP` (e.g. fox 0.008/0.012 ≈ 0.67), about a third are kills and two-thirds are health debits — a consequential, calendar-shaped loss.
- Disease losses settle in the same tick: a new infection quarantines the herd with `severity 0.3`, `daysRemaining 14` and a `HERD_INFECTION` notice (`livestock-tick.ts:500-509`), then applies `diseaseHealthPenalty = severity·2` and `diseaseMortality = (severity·0.05)/365` per phase (`:510-516`); an active `livestock_disease` event adds `CONFINED_OUTBREAK_MORTALITY_PER_DAY = 0.02/365` for confined herds (`:517-520`). The `wildlife` event cuts daily egg units by 10% for its 20-tick window (`:858-872`).

## What is broken or missing for an AI agent

- **Losses arrive without a forecast or an enabling tool.** The only pre-loss signal is `predationAlerts` after bedding/pests decay or after a kill (`predation.ts:504-523`), and the nightly `PREDATION_EVENT` / `FOX_RAID` / `HERD_INFECTION` notices are not mapped by `noticeEnablingTool` (`observe.ts:2165-2178`). An agent sees "Fox kill on H-001" but not which tool would prevent the next one. (F-01, F-07)
- **The fox-raid head-loss half of nightly losses never fires on a standard opening.** `advanceHerdForTick`'s raid branch requires `herd.housing === 'range'` (`livestock-tick.ts:312-320`), which no tool writes (see stage 3). So the event-driven `FOX_RAID` 3%-of-herd loss and the `PREDATOR_PROOFED` "held off" outcome are effectively absent from a public-tool run; only the predation-seam 1-head draw is live. (F-02)
- **Disease-driven loss is too rare to attribute.** Even at the maximum hygiene/carcass multiplier, introduction risk for the opening herd is ~1.5%/season (stage 3), so in most fixed seeds `predationIntroductionMultiplier` never changes a single outcome. The hygiene→disease→loss chain the persona is meant to manage is statistically invisible. (F-04)
- **`injury` is the majority outcome but has no distinct player-facing consequence beyond `healthPct − 5`.** No care/vet work-order is suggested, and `healthPct` recovery is a slow background process; the agent cannot tell an injured herd needs an action. (F-06)

## How to fix

- Add an `enablingTool` (and a `predation` observation block) before Night: publish predicted `nightlyRiskPct`, active event ids and `hygieneOverdueDays`, and map `PREDATION_EVENT`/`FOX_RAID`/`HERD_INFECTION` notices to `manage_predation` / `manage_livestock` in `noticeEnablingTool` (`observe.ts:2165-2178`).
- Make the fox-raid gate reachable (write `herd.housing` from a tool) and add a seeded integration test that a `fox_raid` event on a range herd actually reduces `head` and a `PREDATOR_PROOFED` notice appears when proofed.
- Recalibrate disease introduction so the hygiene/carcass multiplier produces an attributable difference in a 365-day seed, and add a kill/injury reconciliation to `buildObservation` (counts by predator and cause) so the agent can verify that guarding worked.
- Add a vet/care alert when a predation injury lowers `healthPct`, with an enabling tool.

## Evidence

Source-verified: `predation.ts:100,362-468`; `labor-system.ts:537-559,598,943`; `livestock-tick.ts:312-320,500-520,858-872`; `livestock-disease.ts:24-69`; `invariants-livestock.ts:179-205`; `observe.ts:2165-2178`. Runtime probe unavailable (environment EIO), see folder README.
