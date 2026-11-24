# Stage 6 — Ledger bounds (v4)

## Intended behavior

`prompts/47` §3.6 requires genetics record caps on large herds to be safe and not block continued recording.

## Current state

**Works (F-G preserved).** `GENETICS_LEDGER_CAP = 400` (`src/farmbench/engine/livestock-cohorts.ts:75`) matches `MAX_ADVANCED_SYSTEM_ENTRIES = 400` (`src/farmbench/engine/state/invariants-advanced-systems.ts:33`), and `appendGeneticsRecord` trims safely (`:826-845`). Adult purchases now write valid birth dates (probe: `bornYearIndex:0, bornDay:281`), so cap pressure no longer comes with an invalid-record crash.

**Broken/missing.** BG-06 still-open: in default `standard` detail, `advanceHerdDetail` returns early when `detail === 'herd'` (`src/farmbench/engine/livestock-detail-tick.ts:115`), so `calveAnimals` (`:298`) never writes per-head offspring pedigree — only purchases create genetics rows. Source-verified, runtime not re-probed.

## Fix

Run a minimal per-head pedigree/EPD write at calving in standard herds, or document the `realism_v1`/`individual` requirement for this persona.

## Verdict

Ledger bounds are safe; the default ruleset simply never creates most offspring genetics records.
