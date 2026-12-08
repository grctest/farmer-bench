# Pump infrastructure asset — FarmBench entity audit

**Entity:** `pump` infrastructure asset (water pump serving irrigation and stock water), annual inspection due day 110.
**Fixed evidence setup:** seed 42, current/standard ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime behaviour is **not re-probed** (no authorized dispatcher probe; no test harness run in this audit).

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: **Partially functional -> Partially functional**, unchanged by the enhancement pass.)

> **Enhancement pass:** all 10 original findings (P-01..P-10) were re-derived against current source and confirmed; none were invalidated. One new finding was added (NEW-01, Medium: stock water ignores pump field scope). Counts: 10 confirmed / 0 corrected / 0 invalidated / 1 new. Runtime not re-probed.

- **Technical support:** Partially functional. Registration, bounded state, inspection, night failure, repair, stock-water gating, storm/flood condition damage and NAV write-down exist and are wired (`source-verified`). The irrigation-side loop is not closed: pump *condition* is not consumed by irrigation order/execution gates, the post-dispatch block is notice-only, and the annual overdue clock is arithmetically wrong.
- **Economic viability:** Not established. There is no fixed-seed pump economics artifact, and the pump is not in the opening scenario, so a season must first pay 100,000c registration. Registration/repair costs are known; the benefit it prevents (stock-water loss, field access) is only partial. No claim of profitability is made.

## Files

- `stage-01-identity-registration.md` … `stage-11-profit-invariants.md` — one document per prompt stage 3 item, each with an evidence matrix and end-to-end trace.
- `findings-and-fixes.md` — ranked findings with exact fixes and positive/negative regression scenarios.
- `verification.md` — what was verified, what could not be, queries used, evidence-class summary and the fixed setup.

## Evidence labels

`source-verified` (read in current source, file:line), `committed-artifact`, `runtime-probed`, `historical`. All material claims in this audit are `source-verified` unless stated otherwise. Source arithmetic can prove an impossibility or a defect; it cannot prove a dispatcher path succeeds at runtime.
