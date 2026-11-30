# Findings and fixes — labor-compliance-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **historical** (prior-audit leads), **runtime-probed: none**. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config or `lat.md/` file was modified.

**Frame:** seed 1 (recorded, not probed) · ruleset `standard` · canonical/base opening · 365-day horizon. Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### F2

**Severity:** Medium · **Stage:** OPEN (partially mitigated, source-verified)

**Finding (source-verified; re-confirmed against current source).** PPE quantity beyond one unit per employed hand has no protective effect: `usablePPEQuantity` caps at headcount (`engine/labour-compliance.ts:162-165`) and `ppeHazardFactor` only tests `>0` (`:168-179`). `buyPPE` computes `usefulQuantity` (`:495`) and status exposes `ppeAllocation`/`ppeHazardFactor` (`tools/registry/compliance.ts:882-883`), but the public `buy_ppe` result still returns only `costCents` (`:860`), so the agent cannot see wasted spend at purchase time.

**Current symbol.** (embedded in finding)

**Fix (exact symbol).** Return `usefulQuantity` from `buyPPE` in the `buy_ppe` tool result (`tools/registry/compliance.ts:860`); document diminishing quantity in the tool description.

**Positive regression (proposed).** Buying 10 respirators for 2 workers reports `usefulQuantity:2` and does not lower hazard below the single-unit factor.

**Negative regression (proposed).** Buy a second respirator for the same worker; hazard factor stays at the single-unit value with no result-level disclosure.

### F3

**Severity:** Low · **Stage:** OPEN (source-verified)

**Finding (source-verified; re-confirmed against current source).** `pesticide_applicator_filing` is a live third requirement (`engine/labour-compliance.ts:67-72`) advertised by `file_labour_compliance` (`tools/registry/compliance.ts:816`) and exposed in status/liability previews (`:879-884`), although the narrow persona files only two documents. The extra deadline is documented but always on, including for non-spray farms.

**Current symbol.** (embedded in finding)

**Fix (exact symbol).** Either gate the applicator filing out of `get_labour_compliance_status` unless the farm has spray obligations, or document it explicitly as a third always-on duty in the stage persona description.

**Positive regression (proposed).** Non-spray farms see only the two persona filings.

**Negative regression (proposed).** A payroll-only farm still receives an applicator-filing deadline from `observe-alerts.ts`.

Severity tally (open): Medium 1, Low 1.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **F1 — resolved (source-verified).** Closed by: The unfiled-filing dedup marker `labour_filing_unfiled:${yearIndex}:${requirement.id}` is now shared by engine/labour-compliance.ts and engine/finance/payroll-night.ts, so one filing is charged once.

## Current implementation context (post-remediation)

New/relevant symbols: `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`.
Changed files: `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/labour-compliance.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/finance-system.ts`.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.

---

_Historical prior-audit text retained below for continuity; the renewed status above is authoritative._

# Findings and fixes — labour-compliance farmer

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
| F1 | High | OPEN (source-verified) | An unfiled filing is still charged twice: `advanceLabourComplianceNight` charges the full `compliancePenaltyCents` and records an obligation (`engine/labour-compliance.ts:396-411`) while `payrollPenaltyNight` separately charges `labourFollowUpPenaltyCents` for the same requirement/year using marker `labour_filing_unfiled:<year>:<id>` (`engine/finance/payroll-night.ts:35-56`). Dedup authorities differ, so both Night passes post a `fines`/`cash` line. | Choose one owner: remove the unfiled loop from `payrollPenaltyNight` and let `advanceLabourComplianceNight` own all filing penalties, or have it read `compliance.obligations` and skip already-charged requirements. Keep `penalizedYears` as the only late-filing dedup. | One missed filing in a year produces exactly one capped fine and one notice. | Skip a filing for 10 days; two distinct `fines` debits appear for the same requirement/year. |
| F2 | Medium | OPEN (partially mitigated, source-verified) | PPE quantity beyond one unit per employed hand has no protective effect: `usablePPEQuantity` caps at headcount (`engine/labour-compliance.ts:162-165`) and `ppeHazardFactor` only tests `>0` (`:168-179`). `buyPPE` computes `usefulQuantity` (`:495`) and status exposes `ppeAllocation`/`ppeHazardFactor` (`tools/registry/compliance.ts:882-883`), but the public `buy_ppe` result still returns only `costCents` (`:860`), so the agent cannot see wasted spend at purchase time. | Return `usefulQuantity` from `buyPPE` in the `buy_ppe` tool result (`tools/registry/compliance.ts:860`); document diminishing quantity in the tool description. | Buying 10 respirators for 2 workers reports `usefulQuantity:2` and does not lower hazard below the single-unit factor. | Buy a second respirator for the same worker; hazard factor stays at the single-unit value with no result-level disclosure. |
| F3 | Low | OPEN (source-verified) | `pesticide_applicator_filing` is a live third requirement (`engine/labour-compliance.ts:67-72`) advertised by `file_labour_compliance` (`tools/registry/compliance.ts:816`) and exposed in status/liability previews (`:879-884`), although the narrow persona files only two documents. The extra deadline is documented but always on, including for non-spray farms. | Either gate the applicator filing out of `get_labour_compliance_status` unless the farm has spray obligations, or document it explicitly as a third always-on duty in the stage persona description. | Non-spray farms see only the two persona filings. | A payroll-only farm still receives an applicator-filing deadline from `observe-alerts.ts`. |

## Now-fixed / resolved since the 2026-11-28 snapshot
None confirmed.

## Re-verification note
Every carried finding was re-checked by direct `src/` reads on 2026-11-29 at `b170effb`. Row line numbers and symbol owners were refreshed against current source. Findings that no longer reproduce are removed from the open set and listed under Now-fixed; partial mitigations are called out in the Status column. No runtime probe was authorized, so no dispatcher success, 365-day terminal state, or persona profitability is claimed. Committed artifacts (`b22a8a34` reports) are dated leads only.
