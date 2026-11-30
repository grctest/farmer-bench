# Findings and fixes — conservation-lease-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **historical** (prior-audit leads), **runtime-probed: none**. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config or `lat.md/` file was modified.

**Frame:** seed 1 (recorded, not probed) · ruleset `standard` · canonical/base opening · 365-day horizon. Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### F1

**Severity:** High · **Stage:** OPEN (source-verified)

**Finding (source-verified; re-confirmed against current source).** `landEnterpriseNavBucket(state).valueCents` is computed (`engine/scoring.ts:678`) and exposed as `breakdown.landEnterpriseReceivable` (`:728`), but `assembleNav.total` (`:680-702`) never adds it. The published NAV line is breakdown-only; the promised contracted-value asset is dead (and is not double-counted with cash).

**Current symbol.** (embedded in finding)

**Fix (exact symbol).** In `engine/scoring.ts#assembleNav`, include `landEnterpriseReceivable` in `total` only if the cash payment is amortized over the season; otherwise remove the bucket from `RawNavSums`/breakdown or document it as memo-only. Choose one valuation authority.

**Positive regression (proposed).** With one active easement, detailed NAV reflects the banded value once and cash is not inflated.

**Negative regression (proposed).** Today `computeDetailedNav().total` is unchanged by adding an enrollment while `breakdown.landEnterpriseReceivable` grows.

### F3

**Severity:** Medium · **Stage:** OPEN (source-verified)

**Finding (source-verified; re-confirmed against current source).** Enrollment id `LAND-${kind}-${clock.yearIndex}-${enrollments.length+1}` (`engine/land-enterprises.ts:172`) reuses an id after early termination in the same year; `assertLandEnterpriseState` checks only live-id uniqueness, so stale notices/ledger labels can misbind.

**Current symbol.** (embedded in finding)

**Fix (exact symbol).** Use a monotonic counter in `extendedSystems.landEnterprises` (or a `uniqueNoticeId`-style suffix over historical ids) instead of array length.

**Positive regression (proposed).** Terminate then re-enroll same year/kind; ids differ and the old notice still resolves.

**Negative regression (proposed).** Terminate then re-enroll today; both ids equal `LAND-conservation_easement-<year>-1`.

### F4

**Severity:** Medium · **Stage:** OPEN (source-verified)

**Finding (source-verified; re-confirmed against current source).** Night breach clawback is capped by current cash (`Math.min(next.finance.cashCents, ...)` at `engine/land-enterprises.ts:438-446`) and only posts when `clawbackCents>0` (`:457-476`); a cash-poor breacher is marked `breached` but pays 0 with no receivable or payable posted.

**Current symbol.** (embedded in finding)

**Fix (exact symbol).** Post the unpaid clawback to `receivables`/`obligations` with a single `postLedgerEntry` and let `scoreFarmRun` include it; keep the cash cap only for the immediate debit line.

**Positive regression (proposed).** Breach with cash=0 creates a receivable and a later cash sweep collects it.

**Negative regression (proposed).** Breach with cash=0 today pays nothing and no liability appears.

Severity tally (open): High 1, Medium 2.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.


Carried from the prior audit (still confirmed closed):
- **F2 (High) — RESOLVED.** Partial-acre easements now stop cropping: `enrollLandEnterprise` sets `enterpriseUse:'conservation_easement'` unconditionally for `restrictsCropping` profiles instead of only when `acres>=field.acres` (`engine/land-enterprises.ts:206-216`). The prior 'enrolled acres remain plantable' claim no longer reproduces. **Evidence: source-verified** against `b170effb`; runtime n

## Current implementation context (post-remediation)

New/relevant symbols: No new-export symbol maps directly; re-verified authorities are `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise` and `src/farmbench/engine/scoring.ts#assembleNav`.
Changed files: `src/farmbench/engine/state/foundation-seams.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/programs.ts`, `src/farmbench/engine/systems.ts`.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.

---

_Historical prior-audit text retained below for continuity; the renewed status above is authoritative._

# Findings and fixes — conservation-lease farmer

Re-run against current source: 2026-11-29, HEAD `b170effb` (prior audit snapshot `b22a8a34`, 2026-11-28).

Evidence class policy:
- **source-verified** — traced directly in current `src/` on 2026-11-29; this is the basis of every material finding below.
- **committed-artifact** — the prior dated report (`b22a8a34` / 2026-11-28); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no fixed-seed run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit establishes a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed persona profitability. Prior `agent-readiness*/`, `code-quality*/`, sales and environmental reports were consulted only after current findings were formed.

Ranking: **Critical** (core-loop blocker, state corruption, harness crash, money mint) · **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap) · **Medium** (partial mechanic, hidden state, material agent friction) · **Low** (localized schema/document/helper drift).

| ID | Severity | Status | Finding (current source) | Exact fix | Positive regression | Negative regression |
|---|---|---|---|---|---|---|
| F1 | High | OPEN (source-verified) | `landEnterpriseNavBucket(state).valueCents` is computed (`engine/scoring.ts:678`) and exposed as `breakdown.landEnterpriseReceivable` (`:728`), but `assembleNav.total` (`:680-702`) never adds it. The published NAV line is breakdown-only; the promised contracted-value asset is dead (and is not double-counted with cash). | In `engine/scoring.ts#assembleNav`, include `landEnterpriseReceivable` in `total` only if the cash payment is amortized over the season; otherwise remove the bucket from `RawNavSums`/breakdown or document it as memo-only. Choose one valuation authority. | With one active easement, detailed NAV reflects the banded value once and cash is not inflated. | Today `computeDetailedNav().total` is unchanged by adding an enrollment while `breakdown.landEnterpriseReceivable` grows. |
| F3 | Medium | OPEN (source-verified) | Enrollment id `LAND-${kind}-${clock.yearIndex}-${enrollments.length+1}` (`engine/land-enterprises.ts:172`) reuses an id after early termination in the same year; `assertLandEnterpriseState` checks only live-id uniqueness, so stale notices/ledger labels can misbind. | Use a monotonic counter in `extendedSystems.landEnterprises` (or a `uniqueNoticeId`-style suffix over historical ids) instead of array length. | Terminate then re-enroll same year/kind; ids differ and the old notice still resolves. | Terminate then re-enroll today; both ids equal `LAND-conservation_easement-<year>-1`. |
| F4 | Medium | OPEN (source-verified) | Night breach clawback is capped by current cash (`Math.min(next.finance.cashCents, ...)` at `engine/land-enterprises.ts:438-446`) and only posts when `clawbackCents>0` (`:457-476`); a cash-poor breacher is marked `breached` but pays 0 with no receivable or payable posted. | Post the unpaid clawback to `receivables`/`obligations` with a single `postLedgerEntry` and let `scoreFarmRun` include it; keep the cash cap only for the immediate debit line. | Breach with cash=0 creates a receivable and a later cash sweep collects it. | Breach with cash=0 today pays nothing and no liability appears. |

## Now-fixed / resolved since the 2026-11-28 snapshot
- **F2 (High) — RESOLVED.** Partial-acre easements now stop cropping: `enrollLandEnterprise` sets `enterpriseUse:'conservation_easement'` unconditionally for `restrictsCropping` profiles instead of only when `acres>=field.acres` (`engine/land-enterprises.ts:206-216`). The prior 'enrolled acres remain plantable' claim no longer reproduces. **Evidence: source-verified** against `b170effb`; runtime not re-probed.

## Re-verification note
Every carried finding was re-checked by direct `src/` reads on 2026-11-29 at `b170effb`. Row line numbers and symbol owners were refreshed against current source. Findings that no longer reproduce are removed from the open set and listed under Now-fixed; partial mitigations are called out in the Status column. No runtime probe was authorized, so no dispatcher success, 365-day terminal state, or persona profitability is claimed. Committed artifacts (`b22a8a34` reports) are dated leads only.
