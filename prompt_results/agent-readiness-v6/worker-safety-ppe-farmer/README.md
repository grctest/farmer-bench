# Worker safety and PPE farmer — audit index (46)

**Overall verdict: Partially functional.**
**Technical support: Partially functional (source-verified).**
**Economic viability: Not demonstrated as a standalone edge** — penalty avoidance is
real, but PPE/certification expected injury savings are small against their cost;
several purchases are gates (spray/machine) rather than optional investments.

Runtime was **not re-probed** (no tests, scripts, providers, or shell were run).
Every material claim is labelled **source-verified**, **historical**, or
**committed-artifact**. No seed run is claimed; the persona horizon is 365 days,
single ruleset (README.md:13), `--seed 1` is an example only.

## Files

- [1-orientation.md](1-orientation.md) — safety/labour/wellbeing/bin status reads
- [2-certification.md](2-certification.md) — hire/train/manage_workforce certify, task gates
- [3-ppe.md](3-ppe.md) — buy_ppe, hazard factor, worker/owner/machinery rolls
- [4-heat-and-ergonomics.md](4-heat-and-ergonomics.md) — schedules, fatigue, rest
- [5-bin-entry.md](5-bin-entry.md) — bin_entry vs manage_storage enter_bin parity
- [6-employment.md](6-employment.md) — labour filings, payroll, workers comp
- [7-profit.md](7-profit.md) — spend vs injuries/claims/penalties, NAV
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with fixes + regressions
- [verification.md](verification.md) — what was traced, symbol existence, gaps

## Headline findings (see findings-and-fixes.md)

1. **High** — Bin-entry safety gates auto-pass: oxygen defaults to 21% with no
   writer of `binEntrySafety`, any PPE line counts as a harness, any healthy
   employed worker counts as standby observer, and `crustedGrain` is caller-only.
2. **High** — Dual bin paths diverge: denied `bin_entry` books a 5,000c safety
   incident and records owner exposure (twice), while `manage_storage
   enter_bin` via `performBinEntry` does neither; owner exposure is also
   caller-markable `guarded` through the dispatcher.
3. **Medium** — `get_safety_status` reports `ppeStock` from a seam nothing
   writes (always 0) and computes heat from a different weather authority
   than the Night roll.
4. **Medium** — `set_worker_schedule` accepts unbounded `shiftHours`.
5. **Medium** — Certification pass probability keys every exam off the
   machine-operator skill floor; duplicate-credential code is `ALREADY_CONTAINED`.

Prior IDs (WSP-2/4/6/7/8) are **historical only**; current status below is
re-derived from source.
