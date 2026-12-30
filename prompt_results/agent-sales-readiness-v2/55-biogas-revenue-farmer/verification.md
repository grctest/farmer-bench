# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree with a
fixed-seed `1` dispatcher probe.

## Source anchors

| Anchor | File | Symbol | Exported | Caller chain |
|---|---|---|---|---|
| `src/farmbench/engine/diversified-enterprises.ts#buildDigester` | yes | yes (line 1331) | yes | `build_digester` tool (`tools/registry/diversification.ts:361`) |
| `src/farmbench/engine/diversified-enterprises.ts#settleBiogasRevenue` | yes | yes (line 1467) | yes | `settle_biogas_revenue` tool (line 386) |
| `src/farmbench/engine/diversified-enterprises.ts#applyDigestate` | yes | yes (line 1822) | yes | `apply_digestate` tool (line 420) |
| `src/farmbench/engine/diversified-enterprises.ts#DIVERSIFIED_RESALE_SHARE` | yes | yes (line 295) | yes | `buildDigester` (resale value), `diversifiedDisposalProceedsCents` (line 497) |
| `src/farmbench/engine/power-system.ts#powerAvailable` | yes | yes (line 268) | yes | `buildDigester`, `settleBiogasRevenue`, `powerLoadSheddingPolicy` |
| `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` | yes | yes (line 176) | yes | tool registry → dispatcher |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes (line 5509) | yes | dispatcher `get_observation` |
| `src/farmbench/tools/input-schema-fallbacks.ts` / `.json` | yes | yes | n/a | dispatcher argument validation |

## Zero-caller checks

Every helper named in the prompt has a live caller: `buildDigester`,
`settleBiogasRevenue`, `applyDigestate`, `DIVERSIFIED_RESALE_SHARE`,
`powerAvailable`, `diversificationToolEntries` and `buildObservation` all
resolve to a public tool or a chain rooted in one. `creditStandalonePowerSurplus`
is documented as advisory-only and belongs to the energy-export path, not this
lens.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/enterprise-economics.md` (Diversified enterprises; Final energy settlement guards) | yes |
| `lat.md/environmental-systems.md#Manure storage and valorization` | yes |
| `lat.md/land-water.md#Farm utilities` | yes |
| `README.md` (root) | yes |

## Runtime verification

Seed `1` probe executed against the public dispatcher; results in
[probe-evidence.md](probe-evidence.md). Blocker: full 1,460-tick loop not run
(~1 hour at ~2.5 s/tick); 8 ticks plus clock positioning to day 365 were used.
