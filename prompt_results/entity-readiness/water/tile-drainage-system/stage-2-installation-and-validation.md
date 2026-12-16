# Stage 2 — Installation and validation (tile drainage)

Verdict: **Partially functional** [source-verified].

- `validateTileSystem` rejects out-of-range spacing/depth/coefficient; `install_tile` charges 95,000¢/acre, checks cash, frozen ground and already-tiled, and posts cash once; a failure posts nothing.
- **TD-05 (Low)**: the handler always installs `DEFAULT_TILE_SYSTEM` and echoes caller `spacingM`/`depthM`/coefficient/etc. in `ignoredArgs`, so a caller cannot actually design the grid even though the engine `installTile` accepts a system.
- Trace: `tools/registry/field-work.ts:1382-1460`, `tile-drainage.ts#installTile`.
