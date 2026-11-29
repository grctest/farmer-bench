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
