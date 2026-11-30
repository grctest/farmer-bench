# Stage 3 — Entry gating

Question: are unsafe entries actually blocked and logged?

## Design intent

`lat.md/environmental-systems.md` and `lat.md/tool-catalog.md` define the safety gate and the bin-entry tool.

## What works (source-verified)

- `drying.ts#binEntryAllowed` (`:1000`) and `bin-entry.ts#resolveBinEntrySafety` (`:56`) refuse unsafe entries with `LABEL_VIOLATION`-style denials; oxygen, harness and observer conditions are state-derived with `ignoredArgs` so forged caller arguments cannot bypass them. `performBinEntry` (`:160-189`) records denials, and `recordBinEntry` (`:270-358`) records a successful entry with its consequence.

## What is broken / missing for an AI agent

- `crustedGrain` is still read from the caller (`:91`), so the gate can be weakened by declaring a non-crusted state. This is the only caller-controlled safety input that remains.

## How to fix

Derive crusting from persisted wet-holding/storage state or require a work-order confirmation before trusting it.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional hard gate with forged-argument rejection, except caller-supplied crustedGrain (:91) remains open (Low).
