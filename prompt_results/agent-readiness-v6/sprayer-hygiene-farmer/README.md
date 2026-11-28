# Sprayer-hygiene farmer — agent readiness v6

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b22a8a34` (2026-11-28 01:32 UTC). Prior v6 deliverables were dated 2026-11-27 (committed at `265dcc16`); every claimed gap was re-verified by direct reads after `d65e9624` and `b22a8a34`. Prior audit text is retained only as **historical** leads. The engine `sprayer-hygiene.ts` is byte-stable at its prior line numbers; the work-order and fallback callers were re-checked in their current owners.

## Overall verdict: Partially functional

Technical support: registration, priced cleanout, rinsate, label/resistance gates and compliance Night enforcement are source-supported. Five defects remain: two High (invented-apiary notice coverage; free/unlinked stored pesticide), two Medium (per-machine contamination never written or consumed; unvalidated sprayer registration) and one Low (dead residue-preview helper).

Economic viability: **Not verifiable from source alone.** No fixed-seed persona run was executed; no runtime probe was run.

## Persona parameters and evidence policy

- Seed: `--seed 1` (persona parameter recorded; dispatcher run NOT executed).
- RulesetId: `standard`; livestock detail: `herd`; opening scenario id: default/base opening state; horizon: 365 days (1460 ticks).
- Evidence classes used: **source-verified**, **committed-artifact**, **historical**. No claim is labelled **runtime-probed**: no dispatcher probe, `bun test`, check chain, CLI/script run or live model provider was executed.
- Source-derived arithmetic can establish an impossibility; it cannot establish dispatcher success.

## Scope

Chemical-handling steward: register sprayers, clean changeovers, dispose rinsate legally, notify pollinators, keep applications inside label. No pest-threshold strategy, grain trade or livestock audit.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 2 |
| Low | 1 |
| Economic (not verifiable) | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Registration and loads | Partially functional | [stage-2-registration-and-loads.md](stage-2-registration-and-loads.md) |
| 3 | Changeover | Partially functional | [stage-3-changeover.md](stage-3-changeover.md) |
| 4 | Rinsate | Fully functional by source | [stage-4-rinsate.md](stage-4-rinsate.md) |
| 5 | Pollinators and storage | Partially functional | [stage-5-pollinators-and-storage.md](stage-5-pollinators-and-storage.md) |
| 6 | Label gates | Fully functional by source | [stage-6-label-gates.md](stage-6-label-gates.md) |
| 7 | Standing | Fully functional by source | [stage-7-standing.md](stage-7-standing.md) |
| 8 | Profit | Not verifiable | [stage-8-profit.md](stage-8-profit.md) |

## Top open issues

1. H-36-1 (**High**) — `notifyPollinators` validates only `fieldId`; `pollinatorNoticeActive` ignores `apiaryId`, so an invented apiary gives 30-day bloom-spray coverage.
2. H-36-2 (**High**) — `inventoryPesticide` mints free litres with arbitrary shelf life; `storageEfficacyFactor` reads only the first matching record, ignores quantity, and stored litres are never consumed by the spray work-order path.
3. M-36-3 (**Medium**) — `recordContamination` and `sprayEfficacyMultiplier` are called without `machineId`, so per-machine debits are never written or consumed and a cleanout cannot clear its own field debit.

## Now-fixed / re-verified fixed items

- **L-36-5 — FIXED (re-verified).** `fallbackArgKeysFor('manage_sprayer')` now admits `verb` (via `COMMON_TOOL_ARG_KEYS`/`V3_HANDLER_ARG_KEYS`) and `siteId` (`input-schema-fallbacks.ts:740`). The JSON subset still omits them but the exported schema surface does not. **source-verified.**
- **L-36-7 — FIXED (re-verified).** `spray_field` now admits `product`/`rate` via `COMMON_TOOL_ARG_KEYS` (`:744`, `:759`) and `rateLPerAc` via `SPRAY_HANDLER_ARG_KEYS` (`:855`). **source-verified.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
