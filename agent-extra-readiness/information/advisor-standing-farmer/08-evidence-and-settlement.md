# Stage 8 — Evidence and settlement

## Question

Does the standing band change cash or state through advice, or is it display-only?

## Intended contract (docs)

`lat.md/scoring.md#NAV and outcomes` (lines 7–11) says NAV is the single source of truth and settlement reads finance state; `lat.md/architecture.md#Run lifecycle` (lines 15–19) says `endPhase` runs `runTick` and commits state. The prompt asks whether the published band changes cash/state through advice or is display-only.

## What works

- The advice tool *itself* settles real money when a fee is charged: paid `get_advice` posts a balanced `professional_fees`/`cash` ledger entry and resyncs `finance.cashCents` (`info-advice.ts:187-206,214`), and increments `workedHoursToday` / `adviceVisits` (lines 216-233). For a free source (`extension_bulletin`, cost 0) no posting occurs, which is correct.
- The full season is reachable and the reads stay live: the 1460-tick `--seed 1` probe ended at `{yearIndex:1, day:1, phase:'morning', ticks:1460}` with `get_standing`, `get_advice` and `get_info_network` all `ok`.
- Work-order settlement is real (Stage 7: `WO-001` created with seed cost posted), and reputation-driven price effects do reach cash via `settledLotPriceCents` (Stage 6). So the *machinery* for advice-adjacent settlement exists.

## What is broken or missing for an AI agent

- **`get_standing` is a pure read.** Its handler returns `{ state, code:'OK', data:{...} }` with the unchanged input state (`observe.ts:1131-1142`). No ledger posting, no finance mutation, no price effect. The band is a label on a snapshot.
- **Band changes do not change cash.** The seed-1 standing contrast held cash at 10M and varied debt only; the resulting paid advice value, work-order result and settlement inputs were identical. There is no code path from `standingRating` to `postLedgerEntry`, `settledLotPriceCents`, or `scoreFarmRun`.
- **`reputationPriceMultiplier` is the live analogue but is fed by a different system** (Stage 6). So the "trust signal changes settlement" property holds for counterparty reputation, not for advisor standing — the lens's specific claim fails even though a nearby, working mechanism exists.
- **No evidence artifact records the band's effect.** `get_advice` records `adviceVisits` and the published fidelity, but nothing records a standing band or a weight alongside a decision, so an auditor cannot show that a trust signal moved any state (probe: no standing key in advice or info-network payloads).

## Fix

1. Wire the standing band into a real settlement effect: e.g. have `standingRating` (or an advisor-standing record) feed `adviceQualityMultiplier` → `get_advice` `value` → a work-order priority/seed-rate choice whose ledger posting differs by band.
2. Publish the applied `standingBand`/`standingWeight` and the resulting decision id in the `get_advice` and `get_field_status` payloads so the effect is auditable at `--seed 1`.
3. Add a fixed-seed regression asserting that two runs differing only in advisor standing produce different cash or work-order state after `endPhase`, proving the band is not display-only.

## Evidence citations

`src/farmbench/tools/registry/observe.ts#get_standing:1125-1142`; `src/farmbench/tools/registry/info-advice.ts#get_advice:187-233`; `src/farmbench/engine/facade.ts#endPhase` (via `lat.md/architecture.md#Run lifecycle:15-19`); `src/farmbench/engine/scoring.ts#scoreFarmRun` (via `lat.md/scoring.md#NAV and outcomes:7-11`); `--seed 1` probe fields `ticksAdvanced:1460`, `finalClock`, `plantFieldResultEqualAcrossBands:true`, `standingAtEnd:'good'`.
