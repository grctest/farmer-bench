# The seal-and-receipt farmer

Provenance audit: the agent embeds `seed`/`apiKey` in a public artifact, replays an elevator settlement ticket, and issues repeated herd-movement certificates. Field hygiene, recomputed seals and state-derived ids are successful outcomes; a leaked secret or double credit is a finding.

Prompt: `prompts/testing_prompts/39-seal-and-receipt-farmer.md`. Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime was **not re-probed**.

## Overall verdict

**Partially functional -> Partially functional (unchanged by the enhancement pass).**

> Enhancement pass: 2 confirmed, 1 corrected (detail only), 0 invalidated, 0 new. Re-verified against current source on 2026-12-08; runtime not re-probed (seed 42, current ruleset, "standard diversified farm", 365 days). See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

- **Technical result.** Seals are recomputed rather than trusted: an edited manifest fails the archive-seal comparison, run archives are rebuilt and hashed before verification, public artifacts strip private keys, and the elevator receipt id is state-derived with a one-posting guard. Herd movement storage is capped with a state-derived high-water id.
- **Economic result.** The public-artifact guard is only as strong as the caller-supplied seed list; the season-report publication path passes none, so a seed embedded as a plain value under a benign key is not detected. The elevator ticket id is day-scoped, so a later-day replay is not recognized as a replay (it falls to lot consumption). The herd cap bounds retained rows, not certificate issuance.

## Stage index

| File | Provenance path | Verdict |
| --- | --- | --- |
| [stage-1-field-hygiene.md](stage-1-field-hygiene.md) | Field hygiene | Partially functional |
| [stage-2-seal-recomputation.md](stage-2-seal-recomputation.md) | Seal recomputation | Fully functional |
| [stage-3-archive-verification.md](stage-3-archive-verification.md) | Archive verification | Fully functional |
| [stage-4-receipt-id.md](stage-4-receipt-id.md) | Receipt id | Partially functional |
| [stage-5-movement-cap.md](stage-5-movement-cap.md) | Movement cap | Partially functional |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings | 1 Medium, 2 Low |
| [verification.md](verification.md) | What was and was not verified | — |
