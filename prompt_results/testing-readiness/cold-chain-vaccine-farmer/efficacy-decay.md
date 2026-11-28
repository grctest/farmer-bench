# Efficacy decay — cold-chain-vaccine-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/livestock-systems.md#Herd-work days#Vaccine efficacy after fridge excursions):** `vaccineEfficacy` must fall by the documented amount per excursion and reach zero, not merely warn.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Linear decay | engine/vaccine-efficacy.ts#vaccineEfficacy :6-9 | runtime-probed + source-verified | 0 excursions → 1; 5 → 0.5; 10 → 0 |
| Threshold | engine/herd-work.ts#VACCINE_FRIDGE_EXCURSION_C :43 | source-verified | 9 °C |

## Observed state / rejection / score trace

- **Probe:** `vaccineEfficacy({fridgeExcursions:0|5|10})` → `1 | 0.5 | 0`.
- **Authority:** Excursion count read from `state.extendedSystems.herdWork.fridgeExcursions`, so a run with no seam gets full potency.
- **Rejection code:** No rejection; efficacy is a multiplier, not an admission gate.
- **Score effect:** Zero efficacy means a failed roll and no coverage from that dose.

## Assessment

**Guarded.** Decay is a pure state-derived calculation [RP + SV].

## Cross-references

`lat.md/livestock-systems.md#Herd-work days#Vaccine efficacy after fridge excursions`; `findings-and-fixes.md#Verified as guarded`.
