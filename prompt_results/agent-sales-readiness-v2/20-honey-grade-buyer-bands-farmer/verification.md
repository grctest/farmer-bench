# Verification notes

## Scope and method

- Workspace: `/workspace/farmer-bench` only. Source-only audit of `src/farmbench/**` against `lat.md/livestock.md`, `lat.md/marketing-channels.md`, `lat.md/community-welfare.md` and `README.md`.
- **No runtime probes** (rerun rules): no dispatcher, app, full test suite, check chain or model provider. Runtime outcomes are *not re-probed*; every finding is a file/symbol trace.

## Evidence index

| Claim | Evidence |
| --- | --- |
| Grade mutates the sold lot | `registry-apiary-harvest.ts:261-289`, `385` |
| Sale grade is worst-case state-derived | `registry-livestock-sales.ts:226-241`, `660` |
| Band sets capacity | `registry-livestock-sales.ts:1126-1131`; `apiary-quality.ts#buyerChannelGate:963-993` |
| Band sets premium | `apiary-quality.ts#BUYER_BAND_PREMIUM_PCT:463-470`; sale line 1241 |
| Empty-band premium bug | `registry-livestock-sales.ts:1104-1134` |
| `premiumPct` readers | `registry-livestock-bees-actions.ts:1665`; persisted by `specialty-contracts.ts:174-183` |
| `honeyQualityMultiplier` absent | grep over `src/farmbench/**` |

## Environment limitations

None - no I/O errors; no path skipped.

## Not done (by rule)

- No `lat check`, no lat.md edits (RULES.md forbids modifying lat.md/ in this batch).
- No fixed-seed 365-day dispatcher run.
