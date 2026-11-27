# Stage 1 — Orientation

**Verdict: PASS.** The docs name exactly the artifact fields that must be recomputed.

**Doc intent.** `lat.md/validity-evidence.md#Baselines`: `scripts/check-reference-year.ts` "verifies the committed opening/terminal NAVs, profit cents, harvested-lot counts and hashes against a fresh dispatcher run"; `lat.md/validity.md#Publication gates`: V5 checks the reference horizon and deliberate absence of a profitability floor; `lat.md/scripts-and-tooling.md#Calibration and release`: drift check and release workflow run as scripts. `README.md:3-5` says `bun run reference:check` re-verifies NAVs, lot counts, profitability flags and hashes on every `check`.

**Source-verified.** `check-reference-year.ts:74-95` compares `finalHash`, `profitable`, `outcome`, `openingNavCents`, `terminalNavCents`, `profitCents`, `harvestedCropLots`. `computeReferenceAttempts` (`reference-year-common.ts:22-59`) returns exactly those fields. `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` (`check-reference-year.ts:21`). `package.json:15,31-32` wires `reference:check`.

**Runtime-probed.** None: `node scripts/check-reference-year.ts` failed on a `bun:` specifier; bun absent.

**Agent impact.** The field inventory is clear, but the agent has no tool to request the drift verdict — it is script output only.

**Fix.** Expose a status artifact/tool for the drift verdict (F-03-01).
