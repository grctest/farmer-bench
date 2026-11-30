# Stage 6 — Rainfast

Question: does post-spray rain revoke efficacy and force rework?

## Design intent

`lat.md/compliance-trade.md` and `lat.md/weather.md` define rainfast intervals and post-application rain risk.

## What works (source-verified)

- `application-constraints.ts#rainfastMet:136-143` enforces the label's required dry hours *before* application (call at `:362`), refusing with `LABEL_VIOLATION` if too soon after rain. The gate is real.

## What is broken / missing for an AI agent

- **Medium finding:** there is no post-spray term. `agronomy-spray-efficacy.ts#sprayEfficacyForField:6-31` has no rain input, and `spray-ticket-terms.ts#sprayTicketReworkHours:201` covers vague tickets, not rainfall after application. Rain arriving after a legal spray never reduces efficacy or forces rework.

## How to fix

Read seeded precipitation after the last spray in `sprayEfficacyForField`; reduce efficacy below the label rainfast window and trigger bounded rework when efficacy falls short.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: rainfastMet (:215) gates application; post-spray washoff remains open (Medium).
