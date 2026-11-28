# Stage 3 — Stocking and care

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope

`stock_fish_pond`, `manage_fish_pond`; positive integer fingerlings, per-acre cap, fingerling/feed cost, one-time stocking, health/care records, water state and recovery from insufficient cash or an invalid pond.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `stock_fish_pond` and `manage_fish_pond` registered once. | source-verified |
| Reachable | Requires an existing pond, valid fingerling count and cash. | source-verified |
| Executed | `stockFishPond` deducts cash, writes fingerlings/care records; `careForFishPond` updates health/water. | source-verified |
| Effective | Health/care and fingerling counts persist into growth and harvest. | source-verified |
| Observable/recoverable | `get_fish_pond_status` exposes stocking, health, water; specific rejection codes. | source-verified |
| Settled/durable | Fingerling/feed cost post once; per-acre cap `MAX_FINGERLINGS_PER_ACRE`. | source-verified |
| Repeatable/economical | Re-stocking an already-stocked pond rejected; invalid/over-cap/insufficient-cash paths non-destructive. | source-verified |

## Complete trace

- **Public tool / action and schema:** `stock_fish_pond`, `manage_fish_pond`.
- **Registration and availability predicate:** Pond presence; positive-integer fingerlings; cash.
- **Handler:** `stockFishPond` (695-770), `careForFishPond` (913-973).
- **Engine mutation:** Fingerling count, health, water and care records persist.
- **Scheduler / Night caller:** Canonical `aquaculture` tick advances growth Nightly.
- **Persisted state and invariants:** `assertExpansionState` validates pond seam.
- **Observation / alert:** `get_fish_pond_status` exposes stocked state and care due.
- **Ledger / NAV / settlement:** Stocking/feed costs post once to cash.

Exact source symbols: src/farmbench/engine/animal-enterprises.ts#stockFishPond:695-770 / #careForFishPond:913-973 / #MAX_FINGERLINGS_PER_ACRE:118; src/farmbench/engine/state/invariants-extra.ts#assertExpansionState.

## Positive path

Stock a valid pond with positive fingerlings within the per-acre cap; assert care/health records and cash draw.

## Negative / guard path

Stock an invalid pond, over cap, or with insufficient cash; assert a specific rejection with unchanged pond and ledger.

## Findings raised in this stage

None. See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
