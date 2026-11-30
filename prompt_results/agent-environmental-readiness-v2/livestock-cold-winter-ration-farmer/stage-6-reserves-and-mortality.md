# Stage 6 — Reserves and mortality

**Verdict: Reserves settle losses; infinity sentinel lacks a flag.**

## Design intent

`lat.md/nutrient-herd-detail.md#Reserves and mortality` expects cold-driven demand raises to consume reserves and drive losses.

## What works

- [source-verified] `reserveCoverageDays`, `dailyMortality` and `conditionDrift` (`livestock-reserves.ts`) consume reserves and settle shortage losses; the tick debits feed/water by id order via `allocateSequentialShares`.

## What is broken or missing for the agent

- [source-verified] `reserveCoverageDays` returns `Infinity`, mapped to `UNBOUNDED_DAYS_SENTINEL = 999` (`livestock-reserves.ts:350`); `reserveQualityReport` applies `roundDays` at `:344-345` without an `unbounded` flag, so 999 can be read as literal days (L6).

## How to fix

- Emit `unbounded: true` alongside the sentinel in `reserveQualityReport`.

## Renewal (current source)

Stage is functional: `reserveCoverageDays`/`dailyMortality` (`livestock-reserves.ts`) consume reserves and settle shortage losses, and the tick debits feed/water by id order. The only residual is that the 999-day infinity sentinel is published without an `unbounded` flag (F5).
