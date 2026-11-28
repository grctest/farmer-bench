# Stage 4 — Dedupe — prevented-planting indemnity farmer

**Verdict: Partially functional. Evidence: source-verified.**

One indemnity per policy, event and year must survive a multi-day qualifying event, and the marker must not pollute the money map.

## Evidence matrix

| Gate | Symbol | Current source | Evidence |
|---|---|---|---|
| Key derivation | `engine/insurance-engine.ts#preventedPlantingClaimKey` | :339–345 — `pp_claim:<policy>:<event>:<yearIndex>`, deliberately day-independent | source-verified |
| Live caller | `tools/registry/insurance.ts:537` | Key used on every filing attempt | source-verified |
| Duplicate guard | `tools/registry/insurance.ts:542–551` | Rejects if scheduled id exists OR `funds[claimKey] > 0`, returning `ALREADY_FILED` | source-verified |
| Marker storage | `tools/registry/insurance.ts:566–572` | Writes `funds[claimKey] = 1` | source-verified |
| Status reader | `tools/registry/observe.ts:1161–1164` | Reads non-crop claim counts from the same `funds` map | source-verified |

## Trace

- **Exposed / reachable:** `file_prevented_planting_claim` is registered in the insurance domain; gates precede any write.
- **Executed:** the claim handler writes one scheduled item plus one marker atomically; a second attempt fails closed.
- **Effective:** the day-independent key correctly blocks a multi-day event from paying repeatedly.
- **Observable:** `ALREADY_FILED` returns both `itemId` and `claimKey`, so rejection is specific.
- **Settled / durable:** settlement removes the scheduled item but the marker persists (`insurance-engine.ts:348–404`).
- **Repeatable:** guard paths fail safely; no duplicate cash posting found.
- **Shape risk:** `funds` is polymorphic between cents balances and boolean markers (INS-03). No live bug is proven, but a future funds sweep could misread a marker as money.

## What works
Day-independent dedupe is correct and engine-owned; caller cannot override the key.

## What is broken or missing
INS-03 (Low) — claim markers share the money map with balances.

## How to fix
Introduce `programsState.claimMarkers: string[]` (or `insurance.claimedEvents`), key it with `preventedPlantingClaimKey`, update the `ALREADY_FILED` read path, and leave `funds` numeric-only.
