# Dairy cull & replacement farmer — audit (prompt 72)

**Overall verdict: Partially functional.**
**Technical support: Partial.** The buy→standstill→cull→replace loop is live
with a single authoritative sale gate, but the cull outlets price the same
herd differently (one pays a class-discount bypass), a repeat same-day cull
corrupts genetics ids, and bought replacements can be caller-started
mid-lactation at the fixed heifer price.
**Economic viability: Not established** — and distorted by DC-01/DC-03
exploits below. No runtime probe was run.

Persona: herd-turnover manager — cull on value, source replacements honestly,
respect housing caps and arrival standstills, route culls to the best outlet,
keep stalls filled. Probe context recorded, not executed: `--seed 1`, single
`realism_v1` baseline, 365 days. Evidence **source-verified** unless marked;
**runtime-probed**: none.

## Re-audit guard outcomes
- **DC-01 — still open (High), confirmed at current owner**
  `buyLivestock` (`tools/livestock/registry-livestock-sales.ts:1866-1875`):
  caller `lactating:true`/`lactationDay` (either alone suffices,
  `purchaseLactationDay` l.304) is honoured at the fixed catalog price
  (dairy_cow 200000¢/head, `catalog/data/animals/animals.json:130`) on the
  new-herd branch; on the restock branch the value is reported but not applied.
- **DC-02 — resolved as noted:** `replacementTargetForHerd` has live callers
  (`registry-livestock-depth.ts:827`, `tools/registry/foundation.ts:419`);
  residual advisory-only concern downgraded to Low (DC-09).

## Index
- `evidence-matrix.md` — all seven stages, one matrix.
- `01-orientation.md` … `07-profit.md` — stage documents.
- `findings-and-fixes.md` — ranked findings (DC-03…DC-10), exact fixes, +/− regressions.
- `verification.md` — method and limits.

## Top findings
1. **DC-04 (Critical, source-derived)** — `cull_livestock` mints genetics ids
   `${herdId}-C{year}-{day}-{i+1}` restarting every call; a second same-day
   cull of the same herd duplicates ids that the genetics invariant rejects
   (`invariants-advanced-systems.ts:873`), corrupting state for the next tick.
2. **DC-01 (High)** — caller-started mid-lactation dairy purchases at heifer price.
3. **DC-03 (High)** — three different cull quotes: `cull_livestock` pays the
   undiscounted listed price × transport, `manage_livestock sell` pays
   class-curve × procedure, observation read-quote omits procedure/floor.
4. **DC-05 (Medium)** — dairy cull-class SCC trigger compares herd SCC
   (thousands/mL) to 350,000 cells/mL — never fires; fresh (DIM 0) herds
   class as culls via zero yield.
5. **DC-06 (Medium)** — welfare floor (50) enforced only on processor paths,
   not live sell/auction/cull/process outlets, contra `lat.md` intent.
