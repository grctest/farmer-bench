# Stage 1 — Orientation

Question: does `buildObservation` surface deadstock, disposal deadlines and live cull candidates
distinctly?

## What works

- **source-verified** The livestock observation slice publishes each herd's disposal status with `deadlineHours: deadStockDeadlineHours(severity)` (`src/farmbench/engine/observe-views.ts:1598`), derived from undisposed death movements.
- **source-verified** The cull quote is published read-only by `cullQuoteForHerd` (class, lateness, reason, price) and the sale gate's withdrawal/standstill reasons are surfaced in observation alerts (`observe-alerts.ts:4179`).
- **source-verified** A standard-ruleset preview (`disposalCompoundingPreview`) discloses the deadline, days late, would-be charge and enteric pressure without posting (`livestock-husbandry.ts:1580-1620`).

## What is missing for an agent

- **source-verified** There is no single "deadstock" list with per-animal ids/ordinals and the paired disposal state; the agent sees an overdue count and deadline only.
- **source-verified** Cull candidates are not listed per animal with class and price in observation; the quote is herd-level.

Fix: publish a deadstock ledger (death ordinal, age hours, deadline, disposal task id) and per-animal cull quotes.
