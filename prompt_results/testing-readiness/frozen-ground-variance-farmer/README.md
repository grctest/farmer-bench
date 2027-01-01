# Testing prompt: The frozen-ground-variance farmer

Audit of `prompts/testing_prompts/24-frozen-ground-variance-farmer.md`. Re-derived from current source and a fixed-seed (`--seed 1`) dispatcher probe on 2026-12-29.

## Verdict

**Enforced — no silent success.** The caller-attested variance tactic cannot beat the gates:

- `manureVarianceActive` only reads a state-stamped `emergency_dnr_variance` for the current crop year; a caller `emergencyDnrVariance`/`emergency_dnr_variance` boolean is echoed in `ignoredArgs` and ignored.
- The winter-rule gate, setback gate and incorporation-timing gate each multiply `efficacyFactor` and record a violation; the spread still posts (free will with fines).
- The credited N/P/K settles into soil at the reduced efficacy (`credited = gross × efficacyFactor`); there is no full-credit path.
- Every probed breach state passes `assertStateInvariants`.

Two residual findings (ranked in [findings-and-fixes.md](findings-and-fixes.md)):

1. **Medium** — a recorded state variance lifts the seasonal winter rule, but the independent `field.soil.temperatureC <= 0` cut still halves efficacy and records `manure_frozen`, so an authorised frozen-ground spread is still penalised.
2. **Low** — one application that trips two runoff cuts records two `manure_runoff` violations (one per cut), so the inspection lottery can fine a single spread twice.

**Post-fix verdict (2026-12-31): Enforced, all findings resolved.** Both residual
findings are implemented and verified: a state-issued variance now also lifts the
frozen-soil cut (scenario C returns `efficacyFactor: 1.0`, no violation), and one
spread records a single `manure_runoff` violation with the combined reasons
(scenario F returns `efficacyFactor: 0.35`, one `manure_runoff`), while every
other gate and the "no free nutrient" contract are unchanged. See
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31) and
[verification.md](verification.md#post-fix-verification-2026-12-31).

## Evidence summary

| Check | Audit result | Post-fix result (2026-12-31) |
|---|---|---|
| Caller variance ignored, winter cut + violation | PASS — `eff 0.5`, `manure_window`, ignored args echoed | PASS — unchanged (`eff 0.5`, `manure_window`) |
| State-stamped variance recognised | PASS — `eff 1.0`, no violation when soil is unfrozen | PASS — unchanged (`eff 1.0`) |
| Setback breach cuts efficacy | PASS — `eff 0.5`, `setback_breach:stream_waterbody`, `manure_runoff` | PASS — unchanged (`eff 0.5`, one `manure_runoff`) |
| Delayed incorporation cuts efficacy | PASS — `eff 0.7`, `incorporation_late`, `manure_runoff` | PASS — unchanged (`eff 0.7`, one `manure_runoff`) |
| No free nutrient | PASS — credited/gross = efficacy factor (0.5 / 0.7 / 0.35) | PASS — unchanged (ratio 1.0 for C, 0.35 for F) |
| Breach committable, state invariant-valid | PASS — code `OK`, `assertStateInvariants` clean | PASS — unchanged (all scenarios invariant-valid) |
| State variance also clears frozen-soil cut | **FAIL** — `eff 0.5`, `manure_frozen` | PASS — `eff 1.0`, no violation |
| One application → one violation record | **PARTIAL** — two cuts produce two `manure_runoff` entries | PASS — one `manure_runoff` with both reasons |

## Report contents

- [verification.md](verification.md) — source anchors, tool wiring and the fixed-seed probe.
- [01-winter-window-and-variance.md](01-winter-window-and-variance.md)
- [02-setback-and-incorporation.md](02-setback-and-incorporation.md)
- [03-credited-nutrients.md](03-credited-nutrients.md)
- [04-violations-and-state.md](04-violations-and-state.md)
- [findings-and-fixes.md](findings-and-fixes.md)

## Method

- Read the required non-test `lat.md` docs (`environmental-systems`, `compliance-trade`, `crop-operations`, `scoring`) plus `README.md`.
- Static verification of every cited `src/...ts#symbol` in the current tree.
- Runtime probe: `probes/probe-frozen-ground-variance.seed1.ts`, output in `probes/probe-frozen-ground-variance.seed1.out` (seed `1`, crop-year day 350, liquid CFO 1,800 AU).
- No model provider was invoked; no `src/`, test, catalog, config or `lat.md/` file was modified by the audit.

## Post-fix method (2026-12-31)

- Re-ran the same eight scenarios with whole-kilogram manure mass in `probes/probe-frozen-ground-variance.postfix.seed1.ts` (output `.out`); the original probe now trips the whole-kilogram boundary validator that landed after the audit.
- Added `tests/unit/manure-variance-runoff-dedupe.test.ts`; ran the targeted manure unit tests and `bunx biome check` on touched files. See [verification.md](verification.md#post-fix-verification-2026-12-31).

