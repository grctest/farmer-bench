# Stage 2: Tool

Is `manageLivestockDepth` action=auction exposed and routed by the dispatcher?

## Design intent

lat.md/tool-domains#Registry groups: livestock depth actions are split into a registry module.

## Source-verified evidence

- `manageLivestockDepth` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:163`) handles `action === 'auction'` at `:243-427`.
- Live caller: `src/farmbench/tools/livestock/registry-livestock.ts:120,291`, which is the registered livestock tool entry; `manage_livestock` keys (including `action`) are in `src/farmbench/tools/input-schema-fallbacks.ts:244,647`.

## Verdict

WORKS — the auction action is reachable through the public `manage_livestock` tool.

No stage-specific defect found; see `findings-and-fixes.md` for cross-cutting gaps.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
