# 05 — Nightly losses

Stage 5: predation and disease mortality settlement by calendar day.

## What exists and works

- **The Night pass runs every night.** `createLaborSystem` calls `runNightDomainPasses` whenever the completed phase is `night`; it is invoked on both the hired-crew and the owner-only paths (`src/farmbench/engine/labor-system.ts` lines ~550–580 and ~660–675). `runNightDomainPasses` runs `advancePredationNight(next, seed)` (line 571).
- **Settlement is real, not notice-only.** `advancePredationNight` (`src/farmbench/engine/predation.ts`):
  - draws `bernoulli(predationRisk...)`; a hit is `injury` with probability `injuryP / killP`, else `kill` (1 head);
  - on kill: `removeHeadAndValue` (drops head and book value), appends a `death` movement via `appendHerdMovement`, and posts `livestockWriteOffEntries` to the ledger;
  - on injury: `healthPct -= 5`;
  - raises a `PREDATION_EVENT` notice.
  Probe P2 (isolated 365-night loop, seed 1): unguarded → 6 kills, 7 injuries, head 60→54, death movements 6; guarded (electric fence + night penning + 14-day hygiene) → 1 kill, 1 injury, head 60→59.
- **Carcasses feed the disposal clock.** Kills write `death` movements; `uncollectedCarcassCount` pairs them with `dispose` care tasks. `deadStockDisposalGate` raises a `DEAD_STOCK_OVERDUE` notice with `enablingTool: manage_predation`, and `chooseDisposalMethod` records the task and charges the method fee.
- **Predation and disease settle independently.** Disease runs in `advanceHerdDisease` inside `advanceHerdForTick`; active disease adds health penalty and within-herd mortality, and `predationIntroductionMultiplier` raises its introduction hazard (see 03-introductions). The `livestock_disease` event adds confined outbreak mortality.
- **Herd attrition notice.** The livestock tick raises `HERD_ATTRITION` with a `predation X, heat Y, parasites Z` breakdown from `predationLossCents`/`realizedLossCents` (`src/farmbench/engine/livestock-tick.ts` ~line 952).

## What is broken or missing

1. **The 24-event history cap freezes predation permanently.** `advancePredationNight` skips the roll once `herd.predation.events.length >= MAX_PREDATION_EVENTS` (24) (`src/farmbench/engine/predation.ts` line ~925). Events are never trimmed or aged out.
   - Probe P7 (seed 1, 3 years): year 0 = 13 events / 6 kills; year 1 = 24 events / 11 kills; year 2 = **no new events**, head frozen at 49. A long-lived herd becomes permanently immune.
   - **Fix:** retain only the latest `MAX_PREDATION_EVENTS` records (shift/slice) while still rolling risk, or cap only the retained history and feed the 24-event invariant the trimmed array.

2. **The kill is always exactly 1 head regardless of herd size.** `const head = kill ? 1 : 0;` (`predation.ts` ~line 947). Nightly risk is per-herd, not per-head: a 60-head flock and a 1,000-head flock face the same probability and lose the same 1 head.
   - **Fix:** scale head lost with herd size (or publish that the seam is a per-herd categorical risk), and read herd size when computing expected impact. At minimum document it so the model does not scale the flock expecting proportional risk.

3. **The night draw is evaluated on the next morning's clock.** Because `runTick` advances the clock before running systems and `advancePredationNight` reads `state.clock` (not `completedClock`), a kill recorded on the night→morning tick is stamped with the *new* day. This is the same one-day/phase offset that breaks the observed risk prediction (see 02-seasonal-risk).
   - **Fix:** pass the night `completedClock` into `advancePredationNight` explicitly (or take the day from `completedClock`) so event day and draw coordinate match the night being simulated.

4. **`predationLossCents` / `realizedLossCents` are not surfaced in observation.** They live on `HerdState` but no observation/`get_herd_status` field exposes them; the only place an agent sees attribution is inside the `HERD_ATTRITION` notice message. The alert mapping also points `HERD_ATTRITION` at `manage_livestock` (`src/farmbench/engine/observe-alerts.ts` line ~5698), not `manage_predation`.
   - **Fix:** publish `lastNightPredationLossCents`, `realizedLossCents` and the attributed event rows in the herd observation block and `get_herd_status`, and map `HERD_ATTRITION` to `manage_predation` when predation is the driver.

5. **`predationRisk` only drinks `herd.predation.events`, never expiring old events for alert text.** `predationAlerts` slices the last 3 events and keeps reporting kills/injuries indefinitely; a kill from day 10 still emits a high-severity alert on day 365.
   - **Fix:** age-bind event alerts (e.g. only emit for events within the last N days) alongside the day fields already stored on each event.

## Evidence

- `source-verified`: `advancePredationNight`, `runNightDomainPasses`, `removeHeadAndValue`, `appendHerdMovement`, `deadStockDisposalGate`, `predationAlerts`, `livestock-tick.ts` `HERD_ATTRITION`.
- `runtime-probed`: P2 (year kill/injury settlement vs guarded), P7 (24-event cap freezes year 3), P5b (night pass runs on the night→morning tick and stamps the next day).
