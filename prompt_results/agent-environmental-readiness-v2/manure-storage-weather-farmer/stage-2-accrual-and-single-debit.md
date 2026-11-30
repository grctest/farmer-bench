# Stage 2 — Accrual and single debit

Purpose: check mass conservation and no double debit. **Verdict: working**

## Design intent

`lat.md/environmental-systems.md#Manure management` (per-head accrual, application records). [committed-artifact]

## Source verification

- `dailyManureKg:470-478` per-head baselines; `manureReconciliation:399-418` delta -> `fillKg`.
- `advanceManureStorageNight:510-521` fills by capacity share and subtracts `appliedTodayKg`.
- `appliedTodayKg:481-498` ignores records already flagged `storageDrawn`.

## What works

Storage cannot mint mass from a falling herd pool, and a synchronous application is not debited twice at Night; facilities are pro-rata (prior F1 fixed).

## What is broken or missing for an AI agent

No gap at this stage.

## How to fix

None.

## Evidence

[source-verified].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional: dailyManureKg (:470) derives volume from per-head baselines with a single debit.
