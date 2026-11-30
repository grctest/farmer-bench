# Stage 5 — Nightly progression (flood-emergency farmer)

Verdict: **One-shot loss** (`F-03`).

## What works

- **[S]** `emergency-response.ts#advanceIncidentsNight:451-505` notices an overdue incident, computes loss from `lossPerDayCents` reduced by containment, and posts a balanced `losses`/`cash` ledger entry (`:468-488`).
- **[S]** `incidentContainmentFraction` means a well-responded incident pays less, so mitigation is priced.

## What is broken / missing for an AI agent

- **[S]** `F-03`: the first overdue night sets `status: 'escalated'`, `lossPosted: true`, `lastLossDay` (`:489-494`); all later nights return early at `:464`. The published `lossPerDayCents: 22_000` therefore pays once regardless of how long the flood lasts.

## Fix

Post per-night losses with a bounded cap, or rename the field to `oneShotLossCents` and disclose the semantics; publish `lossPosted`/`lastLossDay`.

## Evidence

[S] `src/farmbench/engine/emergency-response.ts:42,451-505`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **One-shot loss (`F-03`)** against current source: stage 'Nightly progression'. Governing symbols re-verified in `src/`: `COLD_STORE_FLOOD_DAMAGE_FACTOR`, `COLD_STORE_FLOOD_PROTECTION_FACTOR`, `compoundLossFactor`, `REPLANT_SEED_UNITS`. Leading caveat: [High] the 1-day condition proxy lens, one-shot incident loss and one-night flood protection remain.
