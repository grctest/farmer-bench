# Findings and fixes — crew-development farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

**Frame:** seed 1 (not probed) · rulesetId `standard` · default/base opening (not probed) · 365 days (1460 ticks). Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### CW-01 — Medium — setSpendLimit validates only worker existence and finite non-negative limitCents; no published cap or manager-authority guard prevents writing an …

**Finding (source-verified).** setSpendLimit validates only worker existence and finite non-negative limitCents; no published cap or manager-authority guard prevents writing an arbitrarily large spend authority to the worker seam. Applies to stage(s) 4.

**Fix.** Bound limitCents by a published MAX_SPEND_AUTHORITY_CENTS and require an owner/foreman authority argument in tools/registry/workforce.ts spend_limit.

**Positive regression scenario (proposed).** A foreman attempting a limit above the published cap receives LIMIT_EXCEEDED and the seam is unchanged.

**Negative regression scenario (proposed).** The owner sets a within-cap limit and delegate_work_order honors it at activation.

### CW-02 — Medium — setWorkerSpecialty checks only worker

**Finding (source-verified).** setWorkerSpecialty checks only worker.skill >= minSkill while attemptCertification is a separate path; a production specialty can reach scheduler qualification without a named safety certificate even though spray requires named certs. Applies to stage(s) 2,3.

**Fix.** Require the safety certificates needed by the target specialty in setWorkerSpecialty, or return MISSING_CERTIFICATION with enablingTool manage_workforce certify.

**Positive regression scenario (proposed).** Assigning spray_hand without sprayer_applicator/wps_handler is rejected with a named enabling tool.

**Negative regression scenario (proposed).** A certified worker is assigned and qualifies for a spray work order.

### CW-04 — Low — hireMarketPoolSize/hireSurgeMultiplier have live registry callers and public exports, but get_hire_market and hire_worker are separate calls bound …

**Finding (source-verified).** hireMarketPoolSize/hireSurgeMultiplier have live registry callers and public exports, but get_hire_market and hire_worker are separate calls bound only by a candidate index; the hired candidate/price is not bound to a quote id. Applies to stage(s) 1.

**Fix.** Have get_hire_market return a quote id consumed by hire_worker so candidate and pay bind to the advertised pool.

**Positive regression scenario (proposed).** A hired worker matches the advertised candidate id and pay from the quote.

**Negative regression scenario (proposed).** A stale quote id is rejected after a market refresh.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **CW-03 — duplicate duty completions — resolved (source-verified).** Closed by: engine/workforce.ts#nextDutyCompletionId (:265,515,688,785) + lastDoneDay/interval guard; uniqueNoticeId.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`. Changed files: `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/scheduler/index.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.
