# Stage 6 — Settlement

Graded lots must reflect loss-adjusted yield and the sale path must be reachable.

## Intended behavior

`lat.md/crops#Yield and harvest` describes graded lots carrying moisture/grade/dock, with a harvest report of applied losses.

## What works now (source-verified)

- `harvestToInventory` / graded lot creation remains wired (`src/farmbench/engine/crop-completion.ts`, `harvest.ts`); `harvestReport` carries rotor/cracked/rock loss fields (`:1172-1173`).
- `sell_spot` remains phase-gated to Evening and requires a current spot quote plus drying/haul for wet lots (v3 probe-confirmed; symbols present). **N-09 working.**

## What is broken or missing now

- No new settlement blocker surfaced. The specific tuned-vs-mistuned bushel figures were v3 probe results and were not re-probed.

## Exact fixes

1. (Optional hardening) add a seed-1 regression asserting tuned settings yield strictly more saleable bushels than mistuned settings after the N-01/N-02 fixes.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
