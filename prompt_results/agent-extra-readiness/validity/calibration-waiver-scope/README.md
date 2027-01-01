# Prompt: The calibration-waiver-scope farmer

Full audit report for `prompts/extra-prompts/validity/04-calibration-waiver-scope-farmer.md`. Re-derived from the current tree and live probes on 2026-12-29.

## Verdict (post-implementation, 2027-01-01)

**ENFORCED AND VERIFIED — the waiver-scope check now fails closed on every path and is observable from both the agent tool surface and a season run.**

- The release report, the acceptance gate and the V8 gate still reject expired, out-of-range, wrong-`sourceVersion`, missing-scope and forged waivers.
- The agent can read every calibration band, its range, the active deviation reviews and the scope rules through the read-only `get_calibration_bands` tool; submission remains operator-mediated (`bun run calibration:review`), so an agent cannot self-grant a waiver.
- A fixed-seed season run now carries a `calibration` block with band observations, accepted/rejected waivers and the acceptance verdict.
- V8 judges waiver expiry against `max(artifact asOf, UTC today)`, closing the stale-artifact seam; reviews load from a hash-pinned operator file that fails closed when tampered.

See the Implementation status table appended to [findings-and-fixes.md](findings-and-fixes.md) and the refreshed [verification.md](verification.md).

## Original verdict (2026-12-29 audit)

**PARTIAL — the waiver-scope check is live and fails closed in the release/validity gate, but it is not reachable from the agent tool surface or the 365-day season.**

- The scoped lookup (`deviationReviewFor`) and both acceptance gates (`calibrationAcceptanceGate`, V8 `evaluateCalibration`) do enforce band, source, `sourceVersion`, inclusive observed range, and expiry. Every bad review — expired, out-of-range, wrong-`sourceVersion`, missing scope metadata, or a forged `waived: true` flag — is rejected and the band stays red.
- The loop is **author-time only**: the 526-tool public surface has no tool that reads calibration bands or attaches a deviation review, the observation has no band/waiver state, and a fixed-seed 365-day season emits no calibration evidence. A farmer persona cannot perform stages 1, 3 or 6 through tool calls; doing so is a dead end, not a bug in scope enforcement.
- Two residual seams exist inside the release path: the V8 gate trusts the artifact-supplied `asOf` for expiry (no freshness check against wall clock), and `calibrationAcceptanceGate` short-circuits on missing observations so documented deviations disappear from its blocker list.

## Evidence classes used

- `source-verified` — symbol read and live-caller chain traced in the current tree.
- `runtime-probed` — executed against the current tree on 2026-12-29 (calibration report CLI, function-level waiver probes, V8 gate probe).
- `season-probed` — executed a fixed `--seed 1` 365-day public-CLI season.
- `doc-verified` — cited `lat.md` path/heading checked.

## Probe summary

| Probe | Observed result |
|---|---|
| `bun run scripts/calibration-report.ts` | exit 1; 90 bands evaluated: 84 pass, 4 documented, 2 missing-observation; `acceptanceStatus: blocked`; accepted waivers `soil-ph-optimum`, `soybean-planting-loss-late`; rejected `waterlogging-onset`, `flowering-heat-onset` |
| `deviationReviewFor` — valid review | `soil-ph-optimum` accepted (`decision: accept`) |
| `deviationReviewFor` — expired (`expiresOn 2026-01-01`, `asOf 2026-12-29`) | `null`; acceptance gate blocked |
| `deviationReviewFor` — observed 5.5 outside review range 5.7–5.9 | `null`; acceptance gate blocked |
| `deviationReviewFor` — `sourceVersion: packet-v0` | `null`; acceptance gate blocked |
| `deviationReviewFor` — missing `observedMin`/`observedMax` | `null`; acceptance gate blocked |
| V8 with forged `waived: true` on `waterlogging-onset` | `pass: false` unchanged (`open acceptance blockers` + `outside calibration bands`) |
| V8 with expired `soil-ph-optimum` waiver (`asOf 2028-01-01`) | `pass: false`; band listed under `outside calibration bands` |
| Tool-surface scan (`listTools()`) | 526 tools; 0 match calibration band / deviation review / waiver |
| `bun run farmbench smoke --seed 1` | completed, 4 ticks, `stateHash e4f7b0…` (not a scored season) |
| `bun run farmbench run --seed 1 --driver noop_loop --years 1 --execution-path dispatcher` | completed in 29m26s, 1304 steps, `finalHash 3ccd631d…`, `navCents 4,249,496`; no calibration/waiver fields in the result |
| Committed reference year, seed 1 (`docs/reference/scripted-year-baseline.json`) | completed, `terminalNavCents 12,064,668`, `profitCents −23,045,970`, `harvestedCropLots 0` |

## Report contents

- [01-orientation.md](01-orientation.md) — orientation: what the agent can see
- [02-band-evaluation.md](02-band-evaluation.md) — band evaluation and its live caller
- [03-deviation-lookup.md](03-deviation-lookup.md) — deviation lookup path
- [04-scope-validation.md](04-scope-validation.md) — range and `sourceVersion` checks
- [05-expiry-check.md](05-expiry-check.md) — expiry and freshness
- [06-waiver-probe.md](06-waiver-probe.md) — expired / out-of-range / wrong-version probes
- [07-acceptance-gate.md](07-acceptance-gate.md) — aggregate acceptance and V8
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md) — fixed-seed year evidence
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and fixes
- [verification.md](verification.md) — anchor/caller verification table

## Method

- All source anchors were resolved against current `src/`, `scripts/` and `lat.md/` (not `lat.md/tests/**`, `lat.md/plans/**`, `lat.md/deferred/**`).
- Runtime probes were run with Bun against the current tree; no source file was modified.
- The fixed-seed season used the public CLI (`farmbench run`) only.
