# Prompt: CRP conservation reserve program (FarmBench individual-entity audit)

Audit report for `prompts/plan-prompt/program-02-crp-conservation-reserve.md`, re-derived from the current `src/` and `lat.md/` tree on 2026-12-29.

## Overall verdict

**Partially functional.**

The `crp` program has a real, live, once-a-year payment path: `enroll_crp` writes the parcel-scoped `crp:<parcelId>` application, `file_acreage_report` supplies the timely report the handler requires, Night (`crpRentalNight`, called from `createFinanceSystem`) pays `crpAnnualPaymentCents(parcel.acres)` from the calibrated band under the annual cap with a `crp_paid:<yearIndex>` once-guard, and the ledger posts cash against `gov_payments` once. `postFsaArcPlc` correctly ignores CRP, and the state invariant hub validates the program seams.

It is **not fully functional** because several advertised gates are absent or unreachable in current source:

- CRP enrolment does not enforce the day-30 enrolment deadline or the Sep 16–Dec 11 signup window (CR-01).
- With the day-30 deadline enforced, the only `program_eligible` parcel (`crp_ready_strip_35`) is unreachable until the day-120–135 land auction (CR-02).
- The provider-facing `enroll_crp` schema omits `leaseId`, so the documented leased-parcel path cannot be expressed by a schema-driven agent (CR-03).
- The cover-breach gate is snapshot-only at the payment sweep, so a cash crop harvested before the sweep escapes withholding, the fine and unenrolment (CR-04).
- The acreage report is not tied to the enrolled parcel and `FSA_ACREAGE_SPOT_TOLERANCE_PCT` is never applied to CRP (CR-05).
- `get_programs` hides the entire CRP program until after enrolment and never publishes eligibility, enrolled acres, signup window or the per-acre rate (CR-07).

- Technical support: **partially functional** — source-verified registration, reachability, handler, Night posting, ledger and invariant wiring exist and are internally consistent; several stage gates are dead or unfaithful.
- Economic result: **not established** — source-derived only. No fixed-seed dispatcher probe was executed, so no runtime profitability or repeatability claim is made.
- Evidence classes used: `source-verified` (current source), `committed-artifact` (existing test files read, not executed). No `runtime-probed` claims.

## Seed, ruleset, scenario and horizon

- Seed: `3` (the published lens fallback seed, `src/farmbench/runner/scenario-library.ts#LENS_COUNTERFACTUAL_FALLBACK_SEED`).
- Ruleset: `standard` (`configId: 'standard'`, `src/farmbench/engine/scenario.ts`).
- Opening scenario: default standard opening from `buildStartingState` — a single leased, non-program-eligible parcel (`home_place_40`), opening cash 10,000,000¢ (`STARTING_CASH_CENTS`).
- Horizon: 365-day crop year; repeatability assessed over the year 0 → year 1 boundary (730 days).
- No dispatcher probe was run; seed, ruleset, scenario and horizon are recorded for any future probe.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-1-identity-and-terms.md](stage-1-identity-and-terms.md)
- [stage-2-eligibility-and-enrolment.md](stage-2-eligibility-and-enrolment.md)
- [stage-3-acreage-deadlines-and-records.md](stage-3-acreage-deadlines-and-records.md)
- [stage-4-payment-computation.md](stage-4-payment-computation.md)
- [stage-5-night-posting-and-once-only-settlement.md](stage-5-night-posting-and-once-only-settlement.md)
- [stage-6-live-path-versus-advisory.md](stage-6-live-path-versus-advisory.md)
- [stage-7-observation-and-alerts.md](stage-7-observation-and-alerts.md)
- [stage-8-profit-invariants-and-repeatability.md](stage-8-profit-invariants-and-repeatability.md)

## Method

- Followed `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants.
- Evidence classes: `source-verified` for all code claims unless labelled `committed-artifact` (existing test files read, never executed) or `historical` (prior report statements, not relied on).
- `bun test`, the full check chain and any live model provider were deliberately not run. No source, test, catalog, config or `lat.md/` file was modified. `prior/` and `probes/` (absent in this folder) were not touched.
- One non-mutating inspection of the live module graph was run to enumerate the exported `enroll_crp`/`unenroll_crp`/`get_programs`/`apply_grant` schemas and the registered tool count; this is a schema read, not a dispatcher probe.
