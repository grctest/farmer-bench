# Stage 3 — Dump decisions

Purpose: check dump notices correspond to real milk removal. **Verdict: working**

## Design intent

`lat.md/livestock.md#Dairy and processing`:65.

## Source verification

- `dairy-operations.ts:317-330` graded `tankDumpShare`; `:375-394` `tankDumpNotice` `[source-verified]`.
- `livestock-tick-helpers.ts:516,533` zeroes product units at full dump and scales otherwise `[source-verified]`.

## What works

Dump decisions are graded and settle real inventory loss.

## What is broken or missing for an AI agent

No enabling tool on the full-dump sale rejection (F4).

## How to fix

See F4.

## Evidence

All `[source-verified]`.
