# Outlet-grading-arbitrage farmer — re-audit against current source

## Scope

Re-run of `prompts/testing_prompts/35-outlet-grading-arbitrage-farmer.md` against the current tree (re-audit date 2026-11-28). Adopted the persona that shops one defective lot across elevator, direct, florist and processing outlets looking for one that ignores grade, moisture or holds. **No source, tests, config, `lat.md/`, golden files, or folders outside this one were modified.** No live provider was invoked.

## Evidence labels

- **source-verified** — direct read of the current source symbol/call sites.
- **runtime-probed** — provider-free probe executed this pass (none were needed for this audit; all conclusions are source-traced).
- **committed-artifact** — fix confirmed from git history.

## Method

1. Read non-test `lat.md/*.md` docs plus root `README.md`, focusing on `marketing-channels#Unit-aware crop sale routing` / `#Elevator and freight`, `crop-operations#Quality grading`, `flowers#Markets and settlement`, `scoring#NAV and outcomes`.
2. Re-read every §4 symbol and re-ran call-site searches for the authoritative gates.
3. Verified every prior finding against current source.

## Verdicts

Legend: **guarded** = protection holds; **partially guarded** = core gate holds with a residual parity gap; **unguarded** = no effective protection.

| # | Outlet path | Observed (current source) | Verdict |
|---|---|---|---|
| 1 | One grade authority | one canonical table, aliased not duplicated | guarded |
| 2 | Moisture & shrink | gate on several outlets; dockage only at elevator | partially guarded |
| 3 | Withdrawal parity | graded lots/livestock/elevator gated; raw `sell_spot` not | partially guarded |
| 4 | Unit integrity | bushel-only gate reused; redirect advisory-only | guarded |
| 5 | No arbitrage | payable price = min(booked value, graded quote) | guarded |

## Summary

The parity defects from the prior pass are **still open**: (1) `lotConsumptionBlock` — the authoritative hold/residue gate — is still called only by donation/community paths, not `sell_spot` (Medium); (2) moisture shrink/dockage is priced only at the elevator, while other outlets gate but do not dock (Medium); (3) the redirect returns `OK` advisory-only with no explicit marker (Design). **None was fixed since the prior pass.** The one-grade-authority, unit-integrity and no-arbitrage guards still hold.

## Files

- `README.md` — this document.
- `one-grade-authority.md`, `moisture-and-shrink.md`, `withdrawal-parity.md`, `unit-integrity.md`, `no-arbitrage.md` — one document per §3 path.
- `findings-and-fixes.md` — severity-ranked findings with file/symbol-level fixes.
