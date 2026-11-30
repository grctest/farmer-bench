# Stage 5 — Export

Purpose: check export is real cash and at-most-once. **Verdict: working**

## Design intent

`lat.md/environmental-systems.md#Waste handling` (haul export) and `lat.md/marketing-channels.md`. [committed-artifact]

## Source verification

- `haulManure:664-769` validates inventory/haul cap/cash, debits freight, credits revenue when `sell`, mints `saleSettled: true` lot.
- `registry/manure.ts:59-79` zeroes a settled lot for zero cash; repeat returns `ALREADY_SETTLED`.
- `registry.ts` registers `manureStorageToolEntries`.

## What works

Haul/debit/export are single-writer and no second credit is minted at sale; catalog price with provisional fallback is disclosed.

## What is broken or missing for an AI agent

No gap at this stage; season-level proof is missing (L3).

## How to fix

Add the paired lens (L3).

## Evidence

[source-verified].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: haulManure mints an already-settled lot; no paired lens (Low) remains open.
