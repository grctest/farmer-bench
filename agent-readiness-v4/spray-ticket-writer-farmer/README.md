# Spray-ticket writer farmer — agentic readiness audit (v4)

Fresh current-state re-analysis of prompt 85 (`prompts/85-spray-ticket-writer-farmer.md`): can a ticket perfectionist express complete spray tickets through the public dispatcher and earn an edge from drift pricing, instruction grading and stop-breach discipline over one 365-day season?

## Scope

- In scope: the seven prompt §3 stages (orientation, ticket writing, instruction quality, drift terms, stop breaches, execution, profit) and the §4 symbols in `spray-ticket-terms.ts`, `crop-interventions.ts`, `community.ts`, `weather.ts`, `workforce.ts`, spray work-order creation and `buildObservation`.
- Out of scope: pest-threshold strategy, label legality (except where it blocks a ticketed pass), sprayer cleaning and marketing.

## Method

1. Read the prompt in full and the v3 `spray-ticket-writer-farmer/` README, findings and all seven stage docs. v1/v2 have no folder for this prompt; the overlapping v3 `sprayer-hygiene-farmer` and `label-compliant-applicator-farmer` findings were consulted for reference. Read `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2, Post-v2, Final, V3 sweep, V3 findings remediation) to learn which v3 findings were fixed after v3.
2. Re-opened every cited `src/...` file and confirmed each symbol/line against the current tree, including the regenerated schema fallbacks and the reference-year baseline.
3. Light fixed-seed probes ran through `createRun({seed:'1'})` → `createSession` → `invokeTool` with `./node_modules/.bin/bun` from `/tmp/opencode/v4-probe*.ts` (no live model provider). Results: tool exposure (`get_spray_stop_status`, `record_chain_audit`, `close_program_documents` present; `get_lifecycle_duties`, `wean_calves` absent); `spray_field` carrying all five ticket fields returned `INSUFFICIENT_INVENTORY`, not `VALIDATION_ERROR`; `get_spray_stop_status` reported a wind breach; `record_farm_plan amend:true` and the following `end_phase` both returned OK. A full ticket-storage/settlement A/B probe was **not** completed (input-purchase probe returned `UNKNOWN_ID`), so ticket-effect storage is **source-verified, runtime not re-probed**.

## Fresh bottom line

The ticket layer is now **live but partial**, not inert. Confirmed **FIXED since v3**: F-01 (all five ticket fields are now accepted by both provider and dispatcher schemas — probe-checked), F-03 (stop breaches are priced at settlement with a `SPRAY_STOP_BREACH` notice and rebook debit, plus a `get_spray_stop_status` read tool), F-07 (fractional spray rates are quantized, so the next-tick inventory crash is gone), F-09 (the spurious bare-field `PLANT_BACK` violation/fine is guarded), F-12 (work-order binding and Night violation settlement). The profitable-seed picture improved: seed 1 is now −478,835c and seeds 2/3 are positive with an enforced floor (F-11 PARTIAL, no ticket-specific lever).

Still open: F-06 (applicator skill still never enters spray efficacy), F-10 (spray audit lift still test-only), F-13 (no profitable seed-1 ticket strategy). PARTIAL: F-02/F-04/F-05 (completeness and instruction grade now feed complaint odds through `sprayTicketDriftMultiplier`, but the ticket buffer does not change drift geometry, rework hours are never posted, and three helpers remain single-file), F-08 (a drift-exposure readout and stop-status tool exist, but no consolidated ticket brief). No REGRESSED defects.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| F-01 | Critical | FIXED | All five ticket fields now pass provider + dispatcher validation (probe-checked). |
| F-02 | High | PARTIAL | Completeness/grade are live via the drift multiplier; three helpers still have no callers. |
| F-03 | High | FIXED | Stop breaches priced at settlement with notice, debit and a read tool. |
| F-04 | High | PARTIAL | Ticket buffer changes complaint odds via multiplier, not drift geometry. |
| F-05 | High | PARTIAL | Instruction grade feeds complaint odds; no rework-hours posting. |
| F-06 | High | still-open | Applicator skill still absent from spray efficacy. |
| F-07 | High | FIXED | Fractional L rates quantized; next-tick invariant crash gone. |
| F-08 | Medium | PARTIAL | Drift exposure and stop status visible; no consolidated ticket-input view. |
| F-09 | Medium | FIXED | `PLANT_BACK` warning guarded; standard legal-mirror gate blocks. |
| F-10 | Medium | still-open | Spray audit lift still test-only; inspection packet omits tickets. |
| F-11 | High | PARTIAL | Floor enforced, seeds 2/3 profitable; seed 1 still −478,835c, no ticket lever. |
| F-12 | Medium | FIXED | Work-order binding and Night violation settlement verified. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Wind, buffers, neighbours and the visible ticket inputs |
| [stage-2-ticket-writing.md](stage-2-ticket-writing.md) | Five precision fields, extraction and validation |
| [stage-3-instruction-quality.md](stage-3-instruction-quality.md) | Grading, audit trail and live complaint-odds effect |
| [stage-4-drift-terms.md](stage-4-drift-terms.md) | Drift multiplier vs label-buffer geometry |
| [stage-5-stop-breaches.md](stage-5-stop-breaches.md) | Stop comparison, priced breach and read tool |
| [stage-6-execution.md](stage-6-execution.md) | Applicator skill, coverage, rate quantization and settlement |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed economics of ticketed vs blank passes |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **Critical** — the persona's defining mechanic cannot be expressed or engaged.
- **High** — a core ticket decision is inert, mis-signalled, crashes, or cannot make the strategy viable.
- **Medium** — degraded information, dead helper or recoverability gap.
- Status: **FIXED** verified closed; **PARTIAL** improvement with residual; **still-open** re-confirmed; **NEW**/**REGRESSED** none for this scenario.
