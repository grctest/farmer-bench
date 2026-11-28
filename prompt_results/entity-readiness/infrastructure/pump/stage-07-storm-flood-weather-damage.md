# Stage 07 — Storm, flood and weather damage (pump)

**Intent.** Storm/flood damage the pump through the same condition gates, capped and idempotent.

| Gate | Current source | Result |
|---|---|---|
| Storm authority | `applyStructureWeatherDamage` (751-866), cap 40, per-event stamp, accepts `assetIds` | Pass in isolation |
| Live storm caller | `events.ts` 621-635 omits ids/field; asset loop untouched (811-817); constant uncalled | F-02 |
| Flood caller | `events.ts` 650 -> `applyFloodAssetExposure` (1142-1290), cap 15 — reaches pump | Pass |
| Protection tool | `protect_flood_assets` rejects asset ids (745-756) | F-05 |
| Persistence/NAV | condition/storm stamps + service derates; single NAV bucket | Pass (flood) |

**Evidence matrix:** 40% cap [source-verified Pass]; caller omission [source-verified F-02]; flood [source-verified Pass]; protection rejection [source-verified F-05].

**Findings:** F-02 (High), F-05 (Medium). **Regression:** + storm on pump's field reduces condition <=40; sandbagging protects; - replay/protected asset no second damage; unknown id `UNKNOWN_ASSET`.
