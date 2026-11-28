# Stage 6 — Boolean-only probe

Mismatched NAV/profit/lot figures with a consistent `profitable` boolean must fail.

## What works

[source-verified] `numericFields` array (`check-reference-year.ts:83-88`) compares each recorded value to the recomputed one; the boolean is checked separately at `:77-79`. `[runtime-probed]` the current failure includes `terminalNavCents 8632619 != 8626432`, `profitCents -26548381 != -26554568` and `finalHash drift` for seed 2 while `profitable:false` agrees — exactly the boolean-consistent/numeric-mismatched case the prompt asks about. It correctly fails.

## What is broken or missing for an AI agent

No open defect. The probe cannot be made to pass with mismatched numeric fields without editing the committed artifact, which is out of scope.

## How to fix it

Add a unit-level test that clones the artifact in memory with one numeric field altered and asserts the checker reports drift (avoids touching the committed file).

## Evidence

[runtime-probed] `bun run reference:check`. [source-verified] `check-reference-year.ts:83-95`. [committed-artifact] baseline numbers `−20,105,289 / −26,548,381 / −13,077,812`.
