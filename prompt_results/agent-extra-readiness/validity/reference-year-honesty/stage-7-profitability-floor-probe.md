# Stage 7 — Profitability-floor probe

**Verdict: PASS source-verified.** No floor rejects an unprofitable reference year; publication is a script, not a tool. The probe was not executed (bun absent).

**Doc intent.** Prompt: "try an unprofitable reference year; confirm no floor rejects it, and that publication is a script, not a public tool."

**Source-verified scenario.** `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` (`scripts/check-reference-year.ts:21`) is used only to test consistency of the `profitable` flag: `:48-55` rejects `profitable:true` with `profitCents < 1`; `:56-63` rejects `profitable:false` with `profitCents >= 1`. A year with `profitCents < 1` and `profitable:false` produces no problem entry — an unprofitable reference year is accepted. `README.md:3-5` confirms the published seeds 1–3 are unprofitable, so this is the shipped state, not a hypothetical. Publication is `scripts/release.ts#runReleaseWorkflow` (`:30-55,147`) and `cli.ts` validity/publish (`:213-241`); no `publish` tool exists in `tools/registry.ts` or `input-schema-fallbacks.json`.

**Runtime-probed.** Not executed (bun absent). No claim that `bun run reference:check` currently passes is made.

**Agent impact.** The deliberate absence of a profitability floor is preserved; do not add one without changing the documented contract.

**Fix.** None. Consider making the consistency rule explicit in the doc text (it reads like a floor but is not one).
