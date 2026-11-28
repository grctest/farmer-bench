# Step 2 — Check for an existing owner

Owner lookup for each literal: [source-verified]

| Literal | Existing owner? | Decision |
|---|---|---|
| `365` in `agronomy.ts` | Yes — `core/calendar.ts:12` `DAYS_PER_CROP_YEAR = 365`, frozen in `lat.md/core-primitives.md` | Reference the owner; `core` ranks below `engine` in `scripts/check-architecture.ts#LAYER_ORDER`, so import is legal |
| `21` spray-drift window | No dedicated owner | `WEED_CONTROL_FRESHNESS_DAYS = 21` (`agronomy.ts:238`) exists but owns a different rule — do **not** reuse |
| `128` seed/model cap | `cli/args.ts` has string-flag infrastructure but no exported cap constant | Propose `MAX_SEED_CHARS = 128` in `cli/args.ts` |
| `24` h/day | No named constant | Propose module-private `MAX_OWNER_OPERATOR_HOURS_PER_DAY` in `catalog/labour.ts` |
| `40` acres | No named constant | Propose module-private `OPENING_LEASE_ACRES` in `catalog/loader.ts` |

Frozen anchors already named and documented: `core/calendar.ts#DAYS_PER_CROP_YEAR`, `engine/clock.ts#PHASE_WINDOWS`, `engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `core/rng.ts#RNG_STREAMS`, `core/errors.ts#ERROR_CODES`, `tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES`. [source-verified / committed-artifact]
