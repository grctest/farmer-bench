# Stage 5 — Weight advice (processing/auction farmer)

**Stage verdict: Partially functional.** Cattle/hog aliases and `weightKg` are accepted, but advice has no live sale/cull timing consumer (PA-02).

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Supported species aliases and weightKg | `marketRhythmToolEntries:20` (`tools/registry/market-rhythm.ts:8,93`), `weightClassAdvice:155` (`market-rhythm.ts`) | source-verified | pass |
| Cannot invent price or bypass gate | advice is read-only; gate enforced at outlet | source-verified | pass |
| Advisory only — no timing decision consumer | no sale/cull tool reads advice | source-verified | PA-02 (Low) |

## Complete trace

- **Public tools / schema:** `manage_markets action=weight` with species alias and `weightKg`.
- **Registration / availability:** `marketRhythmToolEntries:20`; `availableToolsForState:715`.
- **Handler → engine:** `weightClassAdvice:155` returns a class/advice; `advanceMarketRhythmNight:83` maintains rhythm.
- **Scheduler / Night caller:** `advanceMarketRhythmNight:83`.
- **Persisted state / invariants:** read-only advice; `assertStateInvariants:115`.
- **Observation / alert:** advice published.
- **Ledger / NAV:** n/a.
- **Repeatability:** recomputes.

**PA-02 (Low):** wire advice into a result a cull/sale tool consumes as a ready-day hint, or label purely advisory. Positive: advice changes a real delivery/cull day. Negative: advice never changes a sale price or gate outcome.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) PA-02 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#settleDueProcessing`.
Changed files: `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/markets.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/registry/markets.ts`. Historical stage analysis above is retained; no runtime probe was run.
