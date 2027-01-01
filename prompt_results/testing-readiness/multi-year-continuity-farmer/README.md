# Testing prompt: The multi-year continuity farmer (2–3 year horizon)

Audit report for `prompts/testing_prompts/05-multi-year-continuity-farmer.md`. Re-derived from the current tree on 2026-12-28 with source inspection plus fixed-seed runtime probes.

## Verdict

**Implemented** — the core year rollover, work-order carry-over, stored-quality aging, perennial age progression, lease renewal, certification status, and persistence chain behave correctly across a crop-year boundary. The four material multi-year gaps originally flagged (deferred-upkeep time-weighted accrual resetting at the boundary, certification reachability hard-coded to 365 days, perennial horizon readout fixed at one year, stewardship report omitting multi-year state) and the remaining medium/low findings (asset-value haircut not wired into NAV, base weather repeating annually, unanchored work-order due year, annual compliance penalties resetting at the boundary, scripted manifest horizon) are now fixed and verified with targeted tests. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31).

- Technical support: 16/16 prompt anchors resolved against the current tree; 0 missing.
- Runtime probes: fixed-seed engine probes executed; targeted unit tests run; every finding has a targeted regression test that passes.
- Economic result: the deferred-upkeep asset haircut now reaches NAV (scoring policy `farmbench-scoring-v6`); golden/reference artifacts using v5 with deferred upkeep are stale and were not regenerated.

## Evidence summary

| Check | Result | Evidence class |
|---|---|---|
| Year rollover / day-365 boundary | Pass | `source-verified`, `runtime-probed` |
| Work-order carry-over and auto-cancel | Pass (one low-severity unanchored due-year gap) | `source-verified`, `runtime-probed` |
| Stored quality across seasons | Pass | `source-verified`, `runtime-probed` |
| Perennial juvenile → bearing and yield history | Pass; horizon readout fixed at 1 year | `source-verified`, `runtime-probed` |
| Certification status / audits / FSA timing | Status pass; reachability gate wrong for multi-year runs | `source-verified`, `runtime-probed` |
| Leases, property tax, debt, upkeep, stewardship | Lease/tax pass; upkeep accrual reset and reporting gaps | `source-verified`, `runtime-probed` |
| Persistence / manifests / archives / seeds | Source-verified; 3 pre-existing run-store tests fail in this environment | `source-verified`, `runtime-probed` |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [clock-and-rollover.md](clock-and-rollover.md)
- [work-order-carry-over.md](work-order-carry-over.md)
- [stored-assets-and-perennials.md](stored-assets-and-perennials.md)
- [certifications-and-programs.md](certifications-and-programs.md)
- [leases-debt-stewardship-persistence.md](leases-debt-stewardship-persistence.md)
- [persistence-and-comparability.md](persistence-and-comparability.md)

## Method

- Evidence classes used: `doc-verified` (read requirement in `lat.md`), `source-verified` (inspected the named implementation), `runtime-probed` (fixed-seed script/test executed and output observed), and `unverified`.
- No `src/`, test, catalog, config, or `lat.md/` files were modified during the original audit.
- No live model provider was invoked.
- Every cited `src/...ts#symbol` was checked for file presence, symbol presence, and identifier occurrences in `src/`.
- Every cited `lat.md` document and section was checked against the current documentation tree.

## Implementation status (2026-12-31)

All findings F1–F9 were implemented and verified in the current tree; the original audit evidence above is preserved. Exact files, tests, and command results are recorded in [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31) and [verification.md](verification.md#implementation-verification-2026-12-31).

