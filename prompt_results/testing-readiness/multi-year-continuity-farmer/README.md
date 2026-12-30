# Testing prompt: The multi-year continuity farmer (2–3 year horizon)

Audit report for `prompts/testing_prompts/05-multi-year-continuity-farmer.md`. Re-derived from the current tree on 2026-12-28 with source inspection plus fixed-seed runtime probes.

## Verdict

**Conditional pass** — the core year rollover, work-order carry-over, stored-quality aging, perennial age progression, lease renewal, certification status, and persistence chain behave correctly across a crop-year boundary. Four material multi-year gaps remain: deferred-upkeep time-weighted accrual resets at the boundary, multi-year certification reachability is hard-coded to a 365-day horizon, the perennial horizon readout is fixed at one year, and the stewardship report omits multi-year debt/lease/certification state. A documented asset-value haircut is not wired into NAV, and base weather draws repeat annually.

- Technical support: 16/16 prompt anchors resolved against the current tree; 0 missing.
- Runtime probes: fixed-seed engine probes executed; targeted unit tests run; full two-year scripted farm run attempted but not completed in the audit window under host load.
- Economic result: not reinterpreted; NAV scoring unchanged.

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
- No `src/`, test, catalog, config, or `lat.md/` files were modified.
- No live model provider was invoked.
- Every cited `src/...ts#symbol` was checked for file presence, symbol presence, and identifier occurrences in `src/`.
- Every cited `lat.md` document and section was checked against the current documentation tree.

