# Findings and fixes — large crew multi foreman farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

## Still open in current source

### CRE-01 — High — crew economics unproven

**Finding (source-verified).** Extra hands raise capacity (`scheduler/capacity.ts:193,481`) and wages settle (`labor.ts#settleWorkerPay`), but no fixed-seed margin proves payroll + comp + training are repaid by delegated output. `README.md:3` reports the mixed reference unprofitable on seeds 1–3. No dispatcher probe was run.

**Fix.** Add a seed-1 two-foreman/eight-hand driver with a positive NAV assertion and a catalog-estimated crew ROI in `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`.

**Positive regression scenario (proposed).** crewed run ends with positive NAV and one wage posting per worker-day.

**Negative regression scenario (proposed).** idle exhausted hand produces no phantom completion.

### CRE-04 — Medium — penalty markers not visible in compliance status

**Finding (source-verified).** `finance/payroll-night.ts#payrollPenaltyNight` uses `labour_filing_unfiled:<year>:<id>` markers while `get_labour_compliance_status` reads filing records; an agent may see a filing as current while a penalty has already posted. No `assessedPenaltyCents` or `lastPenaltyNight` field was found in current source.

**Fix.** Expose `assessedPenaltyCents` and `lastPenaltyNight` in `get_labour_compliance_status`, sourced from the same penalty Night markers.

**Positive regression scenario (proposed).** status shows the posted penalty and enabling tool.

**Negative regression scenario (proposed).** idempotent re-filing posts no second charge.

## Resolved since the prior audit

- **CRE-02 resolved** — hired hands get worker-specific `rest_worker` recovery on `OPERATOR_EXHAUSTED` (`workforce.ts`).

- **CRE-03 resolved** — `spanLimit`/`foremanAllowlist` published (`delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`).

- **CRE-05 withholding half resolved** — `failedReviewWithholdingCents` (`engine/labor.ts`) disclosed; the autonomy-decision half remains open.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`. Changed files: `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/labour-compliance.ts`, `src/farmbench/engine/scheduler/capacity.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Persona profitability is not claimed where no fixed-seed persona driver exists.
