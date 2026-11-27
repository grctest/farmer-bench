# Stage 5 — Drift check

**Verdict: PASS source-verified.** Every named numeric field is compared; the check fails on any mismatch.

**Doc intent.** Prompt: "which recorded fields are actually compared for drift?"

**Source-verified.** `scripts/check-reference-year.ts`:
- `:32-45` — `kind`, `years`, attempts array length.
- `:48-63` — `profitable` flag consistency against recomputed `profitCents` and `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1`.
- `:74-82` — `finalHash`, `profitable`, `outcome` per seed.
- `:83-95` — numeric tuple `openingNavCents`, `terminalNavCents`, `profitCents`, `harvestedCropLots` with strict `!==`.
- `:107-120` — prose figures in `README.md` and `lat.md/validity-evidence.md` must contain the recomputed profit strings.
- `:122-193` — scenario seed, bands and scenario artifacts (hash, ledger, value flow, outcome, core flag).
- `:195-218` — all `COUNTERFACTUAL_LENSES` re-run and compared via `assertLensCounterfactualDelta`.
- `:220-229` — `problems.length > 0` → error output + `process.exit(1)`.

**Runtime-probed.** Not run (bun absent) — no claim that the current committed artifact passes.

**Agent impact.** When invoked, the check is honest and comprehensive; its weakness is that it is outside release gating (F-03-01).

**Fix.** Feed `problems` into a structured gate artifact (F-03-01).
