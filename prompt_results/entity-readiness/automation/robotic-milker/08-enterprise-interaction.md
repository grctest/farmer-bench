# 8. Interaction with the enterprise it serves

## Scope

A milker without a lactating herd, power or service cannot produce milk; a
control Night with no asset, no power and no input must leave state unchanged;
a named downstream read must consume the persisted delta; a failed or unpowered
milker must not leave the enterprise silently unserved.

## Stage verdict

**Partial (source-verified).** The control Night is a no-op and a dry or
zero-head herd is skipped, but the unpowered collect gap (F-02) and the
overwritten stamp (F-01) break the "must not leave the enterprise silently
unserved" guarantee in two distinct ways.

## Evidence matrix

| Check | Source | Evidence class | Result |
|---|---|---|---|
| Control Night: no asset/rule/power → unchanged | `automation.ts#runNightAutomations` + no-op guards | source-verified | Pass (static source trace) |
| Dry-off herd skipped | `automation-effects.ts#milkableDairyHerd` | source-verified | Pass |
| Zero-head herd skipped | same | source-verified | Pass |
| Non-dairy herd skipped | same (`speciesId !== 'dairy_cow'`) | source-verified | Pass |
| Downstream read consumes delta | `livestock-tick.ts#advanceHerdForTick` → `missed` | source-verified | **Partial (F-01)** |
| Collect works without a parlor | `registry-livestock.ts#collectLivestock` `hasRobot` | source-verified | Pass |
| Collect refuses worn-out robot | `assetForRule` condition filter | source-verified | Pass (`PREREQUISITE`) |
| Collect refuses unpowered robot | same `hasRobot` | source-verified | **Fail (F-02)** |
| Not silently unserved | notices + collect gate | source-verified | Partial |

## Full trace

- **Public tool/action**: `manage_livestock action:collect` (milk),
  `get_herd_status`, `get_automation_status`.
- **Exact schema**: collect takes `action`, `product`, optional `herdId`,
  `unit`, `animalIds`; no automation fields.
- **Registration / availability predicate**: collect is available for a dairy
  herd; milking requires a delivered `milking_parlor` machine or
  `assetForRule(state, 'set_milking', herd.id) !== undefined`.
- **Control Night (static trace)**: with no automation rules, no automation
  assets and no power seam, `runNightAutomations` returns the same state: the
  infrastructure/drainage/waste passes have no seam to mutate, maintenance and
  labour skip on zero assets, both loops are empty, and `advancePowerNight`
  returns `applyPowerAvailabilityBucket(state)` which returns `state` when no
  power seam exists. No ledger entry, notice or herd field changes.
- **Herd eligibility**: `milkableDairyHerd` returns false for non-dairy,
  zero/negative head, and dry-off (`lactationDay >= 245`). So a milker with no
  lactating herd does nothing and does not wear.
- **Downstream read**: after a successful stamp, `productUnitsPerHead` consumes
  the `missed` value to price `missedMilkingFactor` (0.15 per missed session).
  For a herd with `milkingsToday` defined, `advanceHerdForTick` recomputes
  `missed` from `lastMilkingOrdinal`/`milkingsToday` after the stamp (F-01), so
  the persisted delta is discarded and yield is penalised. For a never-collected
  herd (`milkingsToday === undefined`), `lastMilkDay` is consumed by the
  `todayOrd - lastMilked > 1` rule and the stamp works.
- **Collect gate**: with no parlor, `hasRobot` is true only when
  `assetForRule` finds a serviced (`conditionPct > 0`) `set_milking` asset. The
  gate does not call `powerAvailable`, so an outage with no backup still
  permits milk collection (F-02). A worn-out asset yields `PREREQUISITE` with
  `enablingTool: 'buy_machine'`, which is a misleading enabling tool for a
  robot-owning farm (it should name `service_automation`); record under F-02's
  fix.
- **Milk lot**: `collectLivestock` draws from the herd's daily product bucket
  (`resolveProductUnitDraw`), applies hold/withdrawal/SCC/tank gates, and mints
  the graded lot with ledger value. The robot never mints milk.
- **Scheduler / Night caller**: stage 4; `scheduler` before `livestock` in
  `CANONICAL_SYSTEM_ORDER` is the exact ordering that lets the livestock tick
  overwrite the stamp.
- **Persisted state / invariants**: herd milk fields and product buckets;
  `invariants-livestock.ts` bounds `missedMilkings`/dates.
- **Observation / alert**: `get_automation_status` `milkingEffect` says
  `stamp-only: ... call collect ...`; `AUTOMATION_MILKING_DONE` and
  `AUTOMATION_RULE_ADVISORY` are surfaced in notices; `get_herd_status` shows
  missed milkings/last milk day.
- **Ledger / NAV settlement**: no automation ledger entry from the stamp; milk
  cash/inventory settles only in the collect/sale path; delivery/withdrawal/CCPC
  gates stay authoritative.
- **Exact source symbols**:
  `src/farmbench/engine/automation-effects.ts#autoMilking`, `#milkableDairyHerd`,
  `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`,
  `src/farmbench/engine/livestock-tick-helpers.ts#productUnitsPerHead`,
  `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock`,
  `src/farmbench/engine/automation.ts#runNightAutomations`.
- **Evidence class**: `source-verified`.

## Findings

- **F-01 (High)** — stamp overwritten (stage 5).
- **F-02 (Medium)** — unpowered robot still unlocks collect; worn-out refusal
  points at `buy_machine` rather than `service_automation`.

## Regression scenarios

- Positive: dry cow (day 250) with a bound powered robot → Night leaves
  `missedMilkings`/`lastMilkDay` unchanged and charges no wear; a fresh
  lactating herd (`milkingsToday` undefined) is stamped and its yield uses
  `missed = 0`.
- Negative: after a collect (so `milkingsToday` is defined), a Night with the
  robot must still produce `missed = 0`; today it produces `missed = milkings`.
  An outage with no backup must block collect via the robot; today it does not.
