# Prompt: The multi-year organic-transition farmer

You are auditing FarmBench for agentic readiness under **one narrow multi-year lifecycle: a farmer begins a three-year organic transition, farms under the transition rules, builds the record package and passes the audit to earn the organic premium**. The purpose is to find out whether the full transition works end-to-end through the public tool surface — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/compliance-trade.md#Certifications` — transition terms, prohibited inputs, records and audits.
- `lat.md/crops.md#Nutrients and fertilizer` — organic-eligible fertility and cover-crop credits.
- `lat.md/land-water.md#Crop history and rotation` — the multi-year history that supports the transition.
- `lat.md/finance.md#Obligations, tax, and bankruptcy` — the certification fee and record consequences.
- `lat.md/information-programs.md#Programs` — transitional and organic support interactions.

From these documents first, understand how the catalog models transition years, which operations are prohibited during transition, and how audit evidence is recorded.

The prompt requires a **multi-year horizon** — use `--days 730` or longer so the transition and post-transition premium can actually be observed.

## 2. Adopt the persona

Adopt the perspective of an AI agent starting an organic transition. Use a fixed seed (for example `--seed 1`) and a multi-year horizon through the public tool surface; do not invoke a live model provider without explicit operator authorization. Enrol the transitional/organic certification, run the transition years using only allowed inputs, keep the required records, respond to an audit notice, and verify the premium after certification. Also try a prohibited input during transition to see the refusal/consequence.

## 3. Trace the multi-year operational loop

Walk each stage across the transition and check whether the decisions actually change outcome (not notice-only):

1. **Orientation** — do `get_certifications` and observations show the application status, transition days remaining, required records and next enabling tool?
2. **Application and fee** — does `apply_certification` charge the fee, set the transition start and record the eligible acres?
3. **Transition calendar** — does `certificationStatus` / `certificationDaysRemaining` track the multi-year months against the catalog `transition_years` rather than a single-year shortcut?
4. **Input restrictions** — can the agent apply a prohibited fertilizer/pesticide during transition and be refused with a clear consequence (instead of having it silently accepted)?
5. **Record requirements** — does the certification require the documented records, and can the agent log them through the records tool?
6. **Audit** — does the seeded annual audit check `certificationRecordsComplete` and the evidence, and produce a fair pass/fail with a grace/reinstatement path?
7. **Premium** — does the certified crop/livestock premium apply only after the transition completes, and is it visible on the sale settlement?
8. **Year boundary** — does the transition survive a year change with the correct elapsed count and no accidental reset?
9. **Economics** — does the transition's reduced premium/price path and extra cost compare honestly to conventional farming?
10. **Evidence** — does a 730+ day fixed-seed run show the transition status progressing and the premium starting, or is the certification cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether the transition helpers are wired to sale premiums and to the multi-year clock. Specifically verify:

- `src/farmbench/engine/certifications.ts#certificationStatus`, `#certificationStatusFromState`, `#certificationDaysRemaining`, `#certificationOrdinal`, `#certificationEligibleAcres`, `#certificationRecordsComplete`, `#certificationAuditFires`, `#certificationAuditOutcomeKey`, `#certificationOutletMatches`
- `src/farmbench/tools/registry/certification.ts` — `apply_certification`, `log_certification_record`, `get_certifications`
- `src/farmbench/engine/crop-nutrients.ts` — organic-eligible fertility/credits
- `src/farmbench/engine/field-history.ts` — rotation history the transition reads
- Confirm the transition completes on the documented year boundary and that the premium appears only after it completes.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the organic transition lifecycle. Do not audit unrelated certification types beyond shared mechanics. Do not weaken an input or audit guard; report the gap instead. Expected refusals (prohibited input, failed audit) are successful outcomes; a shortcut to premium is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/multi-year-organic-transition/` under `prompt_results/`. Within it create markdown documents mapping each year/stage of the transition, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, per-year notes, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed multi-year transition exercise showing the observed result.
