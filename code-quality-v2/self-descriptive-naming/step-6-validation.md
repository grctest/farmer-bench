# Step 6 — Validation

This step is the acceptance checklist for a **future implementation** of the proposed renames. This audit performed no renames, so the recorded outputs in [validation-evidence.md](validation-evidence.md) are a baseline only.

## Required commands after implementation

```sh
bun run types
bun run lint
bun run check
lat check
bun run reference:check
bun run golden
bun test
bun run api:check
bun run api:barrels
```

Use `--seed 1` for any reproduction and do not invoke a live model provider.

## Behavior-invariance checks

The following hashes must be byte-identical before and after any rename. Captured baseline (this audit):

| Artifact | SHA-256 |
|---|---|
| `docs/reference/scripted-year-baseline.json` | `d2864e89710c9231d390bc0d64e5152ca64253cf09d9788a238be6d1b79c2d37` |
| `src/farmbench/api-manifest.json` | `6567df8841fd82cbb4f6be756e62c7371095123f2ebecff4e76df66c9a26dc87` |
| `tests/golden/noop-run-hashes-001.json` | `d34f9713b7d1ce28fb46977c990ffa56bd68ae61d84fa5d7df19277319c4fd10` |
| `tests/golden/noop-run-hashes-002.json` | `71a5b959c5a5a0043fe5e770d4564234b3cc26d5aa1a5cb7e937eb5ff800e4f1` |
| `tests/golden/noop-run-hashes-003.json` | `0ceb7803a990c5252233a692cedd03561d6eef7133618bcc6346ab1afa2ccf08` |
| `tests/golden/noop-run-hashes-004.json` | `4577a2b77c81bd77aa8325c6e663c728ddf8cb8d25412804b45d7950781949a3` |
| `tests/golden/noop-run.json` | `c1aa42ea34703a06eadee7f01e95b7a9052bc3a55ef79ef021c8e8d397813aa2` |

Reference-year expectation from `README.md`: seed 1/2/3 NAVs `−478,835 / +945,707 / +1,469,650` cents, with the published `profitable` flags recomputed against profit (false claims fail closed). No rename in this report touches scoring, RNG streams, or canonical serialization, so these values must not move.

## Additional per-finding checks

- N-01/N-03/N-09: confirm persisted JSON keys (`vigour`, `moisture`, `nitrogen`, `enabled`) are unchanged after any internal rename; confirm `api:check` still passes.
- N-02: confirm the compatibility aliases keep `agent-extra-readiness/.../probes/*.ts` compiling until those outputs are authorized for edit.
- N-06: confirm `lat check` still resolves the `lat.md/tool-plumbing.md:11` wiki link after renaming `handleParasiteActions` → `tryApplyParasiteAction`.
- All: `bun run check` must stay green; `floating-promises`, `orphans`, and `unused-exports` guards are sensitive to import/export changes.

## Status of this audit

All commands above were **attempted** and blocked by the environment's intermittent filesystem I/O faults; `lat_*` tools returned no index. See [validation-evidence.md](validation-evidence.md) for exact output. No repository state was changed to make a check pass.
