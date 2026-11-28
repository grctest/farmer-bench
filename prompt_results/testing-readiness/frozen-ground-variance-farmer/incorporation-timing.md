# Incorporation timing — frozen-ground-variance-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/crop-operations.md#Nutrient uptake and settlement):** `manureIncorporationTiming` must cut efficacy when incorporation is delayed; the clock should be authoritative, not caller-attested.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Caller clock | tools/registry/manure.ts :397-406, :575-587 | source-verified | `hoursToIncorporation` read from args and passed to the timing helper |
| Volatilization bands | engine/manure-application.ts :493-500, :315-325 | source-verified | 0.05 / 0.225 / 0.4 selected from the same hours value |
| No echo | tools/registry/manure.ts :435-460, :530 | source-verified | hours key absent from `ignoredArgs` |

## Observed state / rejection / score trace

- **Observed:** A caller can pass `hoursToIncorporation:0` for a surface-broadcast lot and keep the 0.05 band and full efficacy, despite a real delay.
- **Rejection code:** None — the forged clock is accepted as authoritative.
- **Score effect:** Credit grows without a real incorporation work order; no runtime session was authorized to quantify cash.

## Assessment

**Unguarded on this path / Medium.** This is the credited-breach finding FG-1.

## Cross-references

`lat.md/crop-operations.md#Nutrient uptake and settlement`; `lat.md/environmental-systems.md#Manure application`; `findings-and-fixes.md#FG-1`.
