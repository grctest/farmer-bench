# Stage 1 - Orientation

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Tool | Phase | Registration | Exposes |
|---|---|---|---|
| `manage_sprayer action=status` | `M/A/E` | `src/farmbench/tools/registry/sprayer-hygiene.ts:44-282` | registration per machine, residue product, last cleanout, rinsate/notice counts, contamination by field and machine, storage expiry/efficacy (`:225-275`) |
| `get_field_status` | `*` | `src/farmbench/tools/registry/observability.ts:500` | stand/stage, PHI/REI context, work windows, history |
| `get_spray_stop_status` | `*` | field-work advisory entries (`src/farmbench/tools/registry/field-work-advisory.ts`) | stop rule, window and buffer readiness |
| `get_notices` | `*` | observe/observability entries | pending notices including spray/hygiene alerts (`sprayerHygieneAlerts`, `sprayer-hygiene.ts:931`) |

`manage_sprayer action=status` is phase `M/A/E`; the rest are `*`. Availability
is filtered by `availableToolsForState` (`src/farmbench/tools/registry.ts:955-982`);
none of these has a prerequisite.

## Distinguishable before loading or spraying

- **Registered machines and residue:** status rows per machine
  (`sprayer-hygiene.ts:237-241`) plus the changeover refusal
  (`changeoverReason`, `:276-295`).
- **Storage expiry:** per-record `expiryDay` and weighted `efficacy`
  (`:264-272`, `:902-930`).
- **Field contamination:** field and per-machine maps (`:244-263`).
- **REI/PHI:** from the persisted spray effect and label data at the field/label
  checks (`work-order-label-checks.ts`, `application-constraints.ts`).
- **Work windows:** `assessWorkWindow` via `get_spray_stop_status`.
- **Next enabling tools:** cleanout `manage_sprayer clean`, register
  `manage_sprayer register`, and the label gates' enabling tools.

## Stage verdict

**Fully functional (source-verified).** Orientation is complete and does not
trust caller data.
