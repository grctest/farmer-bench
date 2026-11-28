# Evidence class — genetics-projection-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/design-decisions.md#Evidence over claims):** Every claim must be labelled source-verified or runtime-probed, never inferred from a helper.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Policy applied | This folder's README and all path docs | runtime-probed + source-verified | pure-function probe recorded; no full-run inference claimed |

## Observed state / rejection / score trace

- **Observed:** The probe establishes purity only; it does not establish settlement or runtime success.
- **Rejection code:** n/a
- **Score effect:** No score claim is made from advisory output.

## Assessment

**Guarded.** Evidence classes are stated on every claim in this folder.

## Cross-references

`lat.md/design-decisions.md#Evidence over claims`; `lat.md/testing-readiness.md#Guard coverage`.
