# Sprayer-hygiene farmer — agent readiness v6 (source-only re-run)

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b170effbbb0f7473ba89e2949e8633039fece41e` by direct reads. Prior v6 text (`b22a8a34`) is **historical** only; every claimed gap was re-opened in current source. `engine/sprayer-hygiene.ts` is byte-stable at prior line numbers; work-order callers and the schema boundary were re-checked in current owners.

**Frame (every artifact):** seed 1 (persona parameter; dispatcher run NOT executed) · rulesetId `standard` · opening default/base (not probed) · horizon 365 days (1460 ticks). Evidence: **source-verified** unless labelled **committed-artifact**/**historical**. No **runtime-probed** claim.

## Overall verdict: Partially functional

- **Technical support:** Partially functional. Registration, priced cleanout, legal rinsate, label/resistance gates and compliance Night enforcement are source-supported. Five prior defects remain source-verified: two High (invented-apiary notice coverage; free/unlinked stored pesticide), two Medium (per-machine contamination never written or consumed; unvalidated sprayer registration), one Low (dead residue-preview helper). One new Low is added: the `legal` argument is absent from the closed schema, so the detection-risk rinsate path is not caller-reachable (L-36-9). Two prior schema/alias gaps remain fixed (L-36-5, L-36-7).
- **Economic viability:** Not verifiable from source alone. No fixed-seed 365-day persona run; the committed reference year is unprofitable on seeds 1–3 (root README, **committed-artifact**) and does not prove this persona.

## Scope

Eight stages of prompt 36 §3. Pest-threshold strategy, grain trade and livestock excluded except where a hygiene decision changes them.

## Severity counts (current)

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 2 |
| Low | 2 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Registration and loads | Partially functional | [stage-2-registration-and-loads.md](stage-2-registration-and-loads.md) |
| 3 | Changeover | Partially functional | [stage-3-changeover.md](stage-3-changeover.md) |
| 4 | Rinsate | Partially functional | [stage-4-rinsate.md](stage-4-rinsate.md) |
| 5 | Pollinators and storage | Partially functional | [stage-5-pollinators-and-storage.md](stage-5-pollinators-and-storage.md) |
| 6 | Label gates | Fully functional by source | [stage-6-label-gates.md](stage-6-label-gates.md) |
| 7 | Standing | Fully functional by source | [stage-7-standing.md](stage-7-standing.md) |
| 8 | Profit | Not verifiable | [stage-8-profit.md](stage-8-profit.md) |

## Top open issues

1. **H-36-1 (High)** — `notifyPollinators` validates only `fieldId` (`sprayer-hygiene.ts:529`) and stores any apiary identity (`:539`); `pollinatorNoticeActive` (`:591-607`) ignores that identity, so an invented apiary supplies 30-day bloom coverage. `apiaryId` is absent from the closed schema, but the handler's `siteId` alias (`registry/sprayer-hygiene.ts:117-122`, `siteId` in `COMMON_TOOL_ARG_KEYS:768`) keeps the path reachable.
2. **H-36-2 (High)** — `inventoryPesticide` mints arbitrary litres at `costCents:0` (`:554-588`); `storageEfficacyFactor` reads only the first matching product and ignores quantity (`:632-640`); no caller links storage to spray inventory (`shelfLifeDays` is also absent from the schema, so the 365-day default applies).
3. **M-36-3 (Medium)** — `applySprayWorkOrder` calls `recordContamination` without `machineId` (`crop-operations.ts:989-994`) and `sprayEfficacyMultiplier` without it (`:717-722`); per-machine debits are never written or consumed even though residue *is* written with a resolved id (`:1002-1007`).

## Now-fixed / re-verified items

- **L-36-5 — FIXED (re-verified).** `fallbackArgKeysFor('manage_sprayer')` admits `verb` and `siteId` via `COMMON_TOOL_ARG_KEYS`/handler keys (`input-schema-fallbacks.ts:451,768`); the exported schema surface admits both aliases. **source-verified.**
- **L-36-7 — FIXED (re-verified).** `product`/`rate` are admitted via `COMMON_TOOL_ARG_KEYS` (`:741,772,787`) and `rateLPerAc` via `SPRAY_HANDLER_ARG_KEYS` (`:883`), with required alternatives at `registry.ts:281-285`. **source-verified.**
- No other prior finding was resolved.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-traced against current `src/` (post-remediation working tree); earlier commit/date metadata above is **historical** and prior status was never inherited.
**Core gaps:** High 2, Medium 2, Low 2 open finding(s). Resolved: L-36-5 — verb/siteId alias gap; L-36-7 — product/rate/rateLPerAc alias gap. No runtime probe was run.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`. Runtime behavior was not re-probed.
