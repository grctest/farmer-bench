# Stage 4 — Deterrence

**Stage verdict:** Functional (live authority)
**Findings:** none
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Single authority | `farm-security.ts#theftDeterrenceFactor 463-506` | source-verified |
| Live theft consumer | `finance/transfers-night.ts#theftNight 155-184` | source-verified |
| Power/camera/seam | `farm-security.ts 467, 484, 504` | source-verified |

## Complete trace

- **Exposed:** factor disclosed on status
- **Reachable:** cameras, controls, patrols and failed fence/gate all feed it
- **Executed:** `theftNight` multiplies realized severity loss by the factor at event trigger
- **Effective:** inventory/cash loss actually falls; not advisory-only
- **Observable:** status and `INVESTIGATION_COST_CENTS` disclosed
- **Settled:** one debit at Night
- **Repeatable:** factor clamped to [0.05, 1] so stacking cannot exceed the cap

## Fix / next step

No fix required; the prompt's "advisory-only" risk does not reproduce.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `farm-security.ts#theftDeterrenceFactor`, `finance/transfers-night.ts#theftNight`. No dispatcher probe, live provider, `bun test` or full suite was run.
