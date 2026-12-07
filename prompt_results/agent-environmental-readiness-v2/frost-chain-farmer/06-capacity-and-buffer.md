# Stage 6 — Capacity and buffer

Are protection capacity limits and any structural frost buffer real, bounded
and effective?

## What works

- Capacity is real and bounded: `MAX_FROST_ARMS_PER_NIGHT = 4`
  (`water-operations.ts:74`) is enforced per night (`CAPACITY_EXCEEDED` with
  `capacityUsed`/`capacity` in the result), addressing the documented C-04.
- Cash is charged through the ledger (`pay(..., 'crop_protection')`,
  `water-operations.ts:396-403`), so arming has a real cost.
- The structural buffer is real and capped: `FROST_BUFFER_C` is
  `{greenhouse: 4, high_tunnel: 2.5, nursery: 1.5, cold_frame: 1}`
  (`protected-cultivation.ts:84-97`), read by `frostBufferC` and applied to the
  planting gate, the harvest gate and the kill threshold
  (`agronomy.ts:1847`). It also raises protected yield
  (`protectedYieldFactor`).

## What is broken or missing for an AI agent

- **Capacity is shared and first-come.** Four arms per night across *all*
  fields means a multi-field operation can protect only four; nothing in the
  observation tells the agent which four are most valuable.
- **No per-field capacity read before arming.** The agent learns capacity only
  from a failed call (`CAPACITY_EXCEEDED`), not from the orientation surface.
- **Buffer is per installed structure only.** `frostBufferC` returns 0 unless a
  structure is installed; there is no gradual buffer, and the buffer caps at
  4 °C, so a deep freeze still kills.
- **The buffer and the guard both feed the same threshold**, so their combined effect can exceed what either published number implies.

## Fix

1. Surface remaining arming capacity and each field's expected survival in the
   orientation block.
2. Let the agent prioritise arms by expected loss (expose per-field stand value).
3. Document the combined buffer+guard threshold in `lat.md/land-water.md`.
