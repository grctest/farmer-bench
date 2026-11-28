# Stage 8 — Evidence and settlement

**Question:** does a fixed-seed 365-day year produce observable evidence that required actions dispatched real tools, or is the mechanic cosmetic?

## What works

- The seam is live end to end in source: `LETTER_TEMPLATES` → `receiveLetters` → `manage_mail` (registered, schema-expressible) → `routeLetter` → `letterDispatcher` → `testForageLot`/`requestConsultation` → mutated state → `lettersAlerts` → `buildObservation`. `src/farmbench/engine/state/invariants-extra.ts#assertLettersState` validates the registered state. **[source-verified]**
- Two of five required actions produce real, settled mutations; three templates are honestly advisory or currently no-op. **[source-verified]**

## What is broken / missing

- No runtime evidence was regenerated this re-run: `bun` is unavailable and no live provider is authorized. The earlier audit's schema blocker is now resolved in source, but a `--seed 1` dispatcher probe remains the only way to demonstrate `dispatched: true ⇒ state delta` across all templates. **[source-verified]**
- Verdict: the mechanic is partially live, partially cosmetic (F1). **[source-verified]**

## How to fix

- Add a scripted fixed-seed probe (mirroring `prompts` guidance) that performs `receive → open → route` for each template and asserts: envelope `code === 'OK'`, `matchesRequired === true`, and a non-empty canonical-state diff for every non-`none` action. Commit its JSON as a `[committed-artifact]` for future audits.
