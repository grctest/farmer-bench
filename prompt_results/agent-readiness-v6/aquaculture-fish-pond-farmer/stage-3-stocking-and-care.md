# Stage 3 — Stocking and care

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source**.

## Scope

`stock_fish_pond`, `manage_fish_pond`; positive integer fingerlings, per-acre cap, fingerling/feed cost, one-time stocking, health/care records, water state, recovery from insufficient cash or invalid pond.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Both tools registered once with required args and aliases. | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries:491-520` / `:672-700` | source-verified | Pass |
| Reachable | Requires an existing built pond; stocking one-time guard on `fingerlings`. | `src/farmbench/engine/animal-enterprises.ts#stockFishPond` | source-verified | Pass |
| Executed | Handler calls engine stocking/care, which posts fingerling/feed costs and records care/water state. | `animal-enterprises.ts#stockFishPond` / `#careForFishPond` | source-verified | Pass |
| Effective | Fingerlings, health/care and drought-bounded water delivered persist and feed growth/mortality. | `animal-enterprises.ts#pondWaterDeliveredL`; `fishPondStatus` | source-verified | Pass |
| Observable / recoverable | Invalid pond/cash/quantity returns specific rejection; no partial stocking. | `animal-enterprises.ts#stockFishPond` | source-verified | Pass |
| Settled / durable | Fingerling/feed costs posted once; pond record persisted. | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Pass |
| Repeatable / economical | Care repeats through the window; economics not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** `stock_fish_pond` (pondId, fingerlings), `manage_fish_pond` (care action, ration/water).
- **Registration / availability predicate:** pond must exist; per-acre cap and positive integer checked.
- **Handler:** engine stocking/care functions mutate pond seam.
- **Engine mutation:** fingerlings, health, care stamps, water delivery persisted; costs debited.
- **Scheduler / Night caller:** daily growth/mortality in canonical tick.
- **Persisted state / invariants:** pond records validated by expansion invariants.
- **Observation / alert:** care-due and water notices with enabling tools.
- **Ledger / NAV / settlement:** costs posted once; fish lot value only at harvest.

## Positive path

Stock a positive integer of fingerlings within the per-acre cap, apply care/water, and observe health/water state.

## Negative / guard path

Re-stock an already stocked pond, exceed cap, or use an invalid pond id; assert specific rejection with unchanged inventory/ledger.

## Findings raised in this stage

None. See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/animal-enterprises.ts#sellFish`, `src/farmbench/engine/animal-enterprises.ts#fishPondStatus`, `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight`. Historical stage analysis above is retained; no runtime probe was run.
