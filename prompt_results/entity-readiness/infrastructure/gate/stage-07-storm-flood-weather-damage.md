# Stage 07 — Storm, flood and weather damage (gate)

**Intent.** Storm/flood damage the gate through the same condition gates, capped and idempotent.

| Gate | Current source | Result |
|---|---|---|
| Storm authority | `applyStructureWeatherDamage` (infrastructure-assets.ts 751-866), cap 40 (line 101), per-event stamp, accepts `assetIds` | Pass in isolation |
| Live storm caller | `events.ts` 621-635 passes no `assetIds`/`fieldId`; asset loop returns assets untouched (811-817); `STRUCTURE_DAMAGE_EVENT_IDS` uncalled | F-02 |
| Flood caller | `events.ts` 650 -> `applyFloodAssetExposure` (1142-1290), cap 15, per-event idempotent — reaches gate | Pass |
| Protection tool | `protect_flood_assets` rejects asset ids (infrastructure.ts 745-756) | F-05 |
| Persistence/NAV | condition/storm stamps + service derates; single NAV bucket | Pass (flood) |

**Evidence matrix:** 40% cap [source-verified Pass]; live caller omission [source-verified F-02]; flood reaches assets [source-verified Pass]; protection rejection [source-verified F-05].

**Findings:** F-02 (High), F-05 (Medium). **Regression:** + seeded storm on gate's field reduces condition <=40; sandbagging protects gate; - replayed event/protected asset -> no second damage; unknown id -> `UNKNOWN_ASSET`.
