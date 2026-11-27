# Stage 1 — Orientation

Intent: observation must expose each flower lot's stored grade, the published haircuts, buyer standing and sale terms before grading or selling (`lat.md/marketing-channels#Direct channels`, `lat.md/community-welfare#Counterparty reputation`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable — injected `EIO` in CLI command modules aborted every attempt before dispatch. Source-verified only.

**Source symbols inspected:** `buildObservation` (`engine/observe.ts:2280`; callers `tools/registry/observe.ts:310`, `runner/play.ts:67`, `runner/delegation.ts:126`), `observe-views.ts:448-507` (flower lot grade/vase life), `GRADE_DISCOUNTS` readout (`tools/registry/quotes.ts:376`), `buyerStanding` readout (`engine/observe-views.ts:1030`, `:1105`), `getBuyerStanding` (`engine/buyer-standing.ts`).

- `observe-views.ts:497-507` exposes `flowerGrade`, `vaseLifeDaysRemaining`, `turgorPct`, `damagePct` and `flowerUnit: 'bunch'` for flower lots, with enabling tool `hold_flowers`/`process_value_added_batch`.
- `quotes.ts:376-377` publishes both `gradeDiscounts` and `canonicalGradeDiscounts` copies of the same table, so the haircut ladder is agent-visible before sale.
- Standing is surfaced per buyer through `observe-views.ts:1030` and `:1105`; the direct-channel standing used at settlement is `getBuyerStanding(state, channelId).score` (`market-channels.ts:728-729`).

**Verdict:** `works` for disclosure. Observation alone moves no cash; all settlement is tool-driven.

**Findings:** F-04 (no runtime proof of the observed values under `--seed 1`).
