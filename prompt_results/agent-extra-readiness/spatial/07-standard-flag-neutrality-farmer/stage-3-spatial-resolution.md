# Stage 3 — Spatial resolution

Question: drive `resolveSpatialConfig` with explicit `STANDARD_SPATIAL` flags; is the result identical to the implicit standard default?

## Source evidence

`STANDARD_SPATIAL` does not exist. The comparable probe is:

```
resolveSpatialConfig(undefined)
resolveSpatialConfig({ cellM: 1, zonesEnabled: true, gridEnabled: true })
```

`resolveSpatialConfig` (`src/farmbench/engine/run-config.ts:118-132`):

- `cellM = override?.cellM ?? SPATIAL_DEFAULTS.cellM` → 1.
- `zonesEnabled = override?.zonesEnabled ?? SPATIAL_DEFAULTS.zonesEnabled` → true.
- `gridEnabled = override?.gridEnabled ?? SPATIAL_DEFAULTS.gridEnabled` → true.
- Throws unless `cellM` is 1, 5 or 10.

Both calls return the same three-field object with the same insertion order (`cellM`, `zonesEnabled`, `gridEnabled`), so canonical serialization of `runConfig.spatial` is identical. `applyRunConfigToState` stores that object in state (`run-config.ts:472`). A partial override like `{cellM: 1}` also resolves identically because the other fields fall back.

## What is missing

- There is no named constant to pass and no CLI/tool flag; the comparison is only possible from code.
- `{cellM: 5}` or `{cellM: 10}` resolves to a different config and does change grid geometry (`gridGeometryFor`), so only the equal-value case is neutral.

## Assessment

Explicit equal flags resolve to the identical config object. Neutrality holds for that case by construction.

Runtime behavior: **not re-probed**.
