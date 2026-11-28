# Committable but costly — frozen-ground-variance-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/environmental-systems.md#Manure management):** A breach may post, but efficacy drops and a violation is recorded once.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Breach path | tools/registry/manure.ts :473-481 (winter), :566-568 (setback) | source-verified | efficacy factor cuts and `recordViolation` once |
| Record | tools/registry/manure.ts :624-661 | source-verified | record carries `efficacyFactor` and `setbackBreach` flags |

## Observed state / rejection / score trace

- **Observed:** Winter or setback breach posts with 0.5/efficacy cut and a `manure_window`/setback violation; the spread is not silently free.
- **Rejection code:** No hard block by design; violation kind recorded once per application.
- **Score effect:** Lower credited nutrients and possible inspection fine reduce NAV.

## Assessment

**Guarded** for winter/setback breaches; the incorporation-clock path bypasses the cost (FG-1).

## Cross-references

`lat.md/scoring.md#NAV and outcomes`; `findings-and-fixes.md#FG-1`.
