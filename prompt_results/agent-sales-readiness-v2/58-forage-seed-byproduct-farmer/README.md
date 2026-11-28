# The forage-seed-byproduct farmer — agentic-readiness re-audit (sales lens)

**Verdict: hay and RFV live; seed/byproduct absence is by design.** `sell_forage` settles tested RFV through the engine quote and debits inventory; seed is buy-only and byproducts are refused at every owned sale path. The defects are an unreported ignored-price argument and RFV evidence injected rather than tested in the committed lane.

## Scope and method
Read root `README.md` and all non-test `lat.md/` docs (no `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`), then traced every section-3 stage and every named section-4 symbol to its definition and all callers in current `src/farmbench/`. Every gap was re-verified; findings that the current source no longer supports are marked resolved. The prior "no probe" limitation is closed on this re-run.

## Evidence standard (re-run, current source)

Every claim below carries one of three labels:

- **source-verified** — exact `src/farmbench/...` symbol plus its live-caller chain in current `src/` (checked on this re-run, not inherited from the prior sweep).
- **runtime-probed** — a fixed-seed (`--seed 1`) dispatcher or scripted-year probe run on this re-run. The probe harness is `node --import /tmp/opencode/register.mjs /tmp/opencode/<probe>.ts`; the loader shims `bun:sqlite` to Node's built-in SQLite and supplies the `Bun` globals used by catalog loading. No workspace source, config, test or golden artifact was modified by the harness, and no live model provider was invoked.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json` read as committed evidence only; the corresponding scenario was also **runtime-probed** again this re-run where noted.

Prior-sweep findings that the current source no longer supports are marked **NOW-FIXED** in `findings-and-fixes.md` and removed from the active severity list. Stale prompt premises are recorded as Info, never as defects.

## Probe commands used on this re-run

- `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe58b.ts`
- `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-year.ts`

## Document index

| Stage | Document | One-line status |
|---|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Stage 1 — Orientation — Forage storage bands and graded lots are observable, but a seed-1 observation with no forage state exposes no forage sale slice. |
| [stage-2-storage.md](stage-2-storage.md) | Stage 2 — Storage — Stored hay lots are real inventory state that a sale debits; spoilage is bounded by storage quality. |
| [stage-3-rfv-test.md](stage-3-rfv-test.md) | Stage 3 — RFV test — A tested RFV changes the settled price through persisted lot state; the test is not advisory. |
| [stage-4-forage-sale.md](stage-4-forage-sale.md) | Stage 4 — Forage sale — `sell_forage` is exposed and settles from the engine quote; a caller price is ignored but not reported as ignored. |
| [stage-5-seed-path.md](stage-5-seed-path.md) | Stage 5 — Seed path — Seed is buy-only: a deposit is a cost and `byproductSaleGate` refuses seed at every owned sale path. |
| [stage-6-byproduct-path.md](stage-6-byproduct-path.md) | Stage 6 — Byproduct path — There is no live byproduct sale branch; the livestock-product tool refuses non-livestock products and the gate refuses seed/digestate. |
| [stage-7-settlement-ticket.md](stage-7-settlement-ticket.md) | Stage 7 — Settlement ticket — Hay posts real cash and debits inventory; no phantom seed/byproduct revenue is created. |
| [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Stage 8 — Settlement and evidence — The committed 365-day lane sells hay but never orders an RFV test, so RFV sensitivity is unproven in season evidence. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked, source-verified and runtime-probed. |

## Top findings

- F-01 (Medium): `sell_forage` ignores caller price without an echo.
- F-02 (Medium): the 365-day lane never orders an RFV test.
- F-03 (Info): no seed/byproduct revenue path is correct by design.
- F-04 (Low): no forage sales slice at seed-1 orientation.
