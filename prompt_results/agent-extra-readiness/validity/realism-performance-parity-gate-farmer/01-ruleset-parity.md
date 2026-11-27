# Stage 1 — Ruleset parity

Intent: does enabling zones and grid leave the canonical hash and opening/final NAV unchanged for `standard`?

## Source trace (source-verified)

- `src/farmbench/engine/run-config.ts#resolveRunConfig:140-148` — `standard` forces zones/grid off; `realism_v1` defaults to 1 m zones + grid on. `VALID_RULESETS:82` accepts only those two ids; `:100` throws on anything else.
- `src/farmbench/engine/facade.ts:118` — run config is part of the run identity, so a `realism_v1` run is a distinct ruleset (its hash is expected to differ from `standard`).
- `src/farmbench/cli/commands/run.ts:62-63` validates `--ruleset`.
- There is no fixed-seed `standard` vs `realism_v1` hash/NAV parity probe in `scripts/validity-gates.ts#runSelfCheck` or in any release command; `runPerformanceProfile:367-372` checks night-close parity only, inside a profiler with no caller.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| `standard` cannot silently gain grid/zones | source-verified | `run-config.ts:140-148`. |
| Canonical-hash parity is enforced by a gate | source-verified (negative) | grep: no `rulesetId` field in `ValidityEvidence` (`gates.ts:151-166`); no parity command in `RELEASE_COMMANDS` (`release.ts:30-55`). |

## Verdict
**Not runtime-probed** — no fixed-seed dispatcher run was executed for this stage (no operator authorization for dispatcher probes in this audit). From source, `standard` is protected by config coercion, but no observable artifact proves opening/final NAV and hash parity across the option.

## Fix
Add a fixed-seed `--ruleset standard` vs `--ruleset realism_v1` parity command that asserts `standard` hashes/NAVs are unchanged when the spatial knobs are toggled off, and emit the pair of hashes in the profile artifact's parity proof.
