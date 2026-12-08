# Honey farmer (apiary only) — audit index

Persona: an apiary-only enterprise (colonies, pollination, honey) run for one 365-day season.

**Overall verdict: Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially functional, unchanged)
**Enhancement pass:** confirmed 2 · corrected 0 · invalidated 0 · new 1; HNY-01 kept as Needs-runtime (no runtime re-probe).
- Technical support: Partially functional — the apiary tool surface, harvest gating, extraction
  advisory split and sale gates are wired to real engine code; the colony/pollination/oversupply
  helpers have live callers. Some documented alias gaps are stale.
- Economic result: **Not verifiable** — no fixed-seed apiary-only 365-day margin artifact; runtime
  not re-probed.

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: **not re-probed**.

## Documents
- [stage-orientation.md](stage-orientation.md)
- [stage-establishment.md](stage-establishment.md)
- [stage-colony-management.md](stage-colony-management.md)
- [stage-pollination.md](stage-pollination.md)
- [stage-harvest.md](stage-harvest.md)
- [stage-sale-and-profit.md](stage-sale-and-profit.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
