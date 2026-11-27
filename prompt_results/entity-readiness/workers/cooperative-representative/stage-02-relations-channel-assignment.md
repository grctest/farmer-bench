# Stage 2 — Best/worst relations and channel assignment

**Verdict: Partially functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `communityStandingBand` ally..hostile | `src/farmbench/engine/community.ts:119-126` | source-verified |
| Standing multipliers 0.95..1.05 / terms offset | `src/farmbench/engine/community.ts:129-140` | source-verified |
| Premium only at trusted buyer band | `src/farmbench/tools/registry/community.ts:534-542` | source-verified |

## Complete trace

- `deliver_to_coop` checks counterparty kind, blacklist, sale block, moisture, capacity before quoting.
- Premium applies to the graded quote; standing is mirrored to neighbour-coop and coop_contract after settlement.
- `buildObservation` publishes co-op standing/band/capitalCallCents/enablingTool (`engine/observe.ts:2515-2537`).

## §3 specific checks

- Low standing is not excluded unless blacklisted, but loses the premium.
- The band governing premium is the blended buyer band, not the neighbour band (CR-01).
- Caller `premium`/`price` are reported in `ignoredArgs` (`community.ts:423-428`).

## Findings raised here

- CR-01 (Medium)
