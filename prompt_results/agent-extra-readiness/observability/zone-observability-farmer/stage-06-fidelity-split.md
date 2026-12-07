# Stage 6 — Fidelity split

Confirm these slices are empty in standard and standard observations are unchanged.

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | additive module `realism/zone-observation.ts` |
| Reachable | Pass | called from observe-views.ts |
| Executed | Not re-probed | — |
| Effective | **Not as specified** | there is no `standard` ruleset to compare against (F08-1) |
| Observable/recoverable | Pass | zone slice simply empty without zones |
| Settled/durable | n/a | read-only |
| Repeatable/economical | Pass | pure |

- `lat.md/spatial-realism.md` (3-5): "Every run uses one realism mode … There is no standard/realism toggle". README rulesets: "Single mode only … no `--ruleset` flag".
- The additive guarantee still holds structurally: `buildZoneAlerts` reads `field.zones ?? []` and `herd.cohorts ?? []`, so it returns `[]` when there are no zones/cohorts (zone-observability.ts:575-712).
- "Standard byte-identical" cannot be exercised as a seed comparison; it is a legacy no-zones path.
- Source symbol: `src/farmbench/engine/realism/zone-observation.ts`, `src/farmbench/engine/run-config.ts#SPATIAL_DEFAULTS`.
- Evidence class: source-verified.
