# Step 4 — Adapter drift

Evidence: **[SRC]** + [RT]

- `src/farmbench/validity/bundles.ts#detectAdapterDrift:85` — canonical configuration changes that must become a separate leaderboard row. [SRC]
- Callers: only `tests/unit/validity/scoring-validity.test.ts:39,412,572`. No `src/**` or `scripts/**` caller exists. [SRC]
- `runner/results.ts#buildLeaderboard:966+` groups records by `JSON.stringify([record.provider, record.modelKey])` only; no rules/catalog/scoring/settings/engine-build comparison and no fail-closed policy for provenance-less records. [SRC]
- `bun test tests/unit/validity/scoring-validity.test.ts`: 13 pass / 0 fail — the detector itself works in isolation. [RT]
- `lat.md/validity-evidence.md#Archive and drift comparison` claims drift forces a separate leaderboard row rather than a silent cross-model merge. [SRC]

Finding 1 stands. **Fix**: call `detectAdapterDrift` in `buildLeaderboard` before grouping; define and enforce a fail-closed policy for records with missing provenance; add a test mirroring `scoring-validity.test.ts:412` that feeds two drifted provenance records and asserts a throw or separate rows; update the doc to the implemented policy. No published code value changes for consistent inputs.
