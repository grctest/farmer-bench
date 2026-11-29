# Stage 01 — Identity and registration

**Stage verdict:** Functional; identity premise stale (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| Windrows are a bounded collection, `MAX_COMPOST_WINDROWS = 12` | `manure-storage.ts:103,117` | source-verified |
| Parent facility kinds cap `MAX_MANURE_FACILITIES = 12` | `:102,355` | source-verified |
| Turn/cure labour constants | `:99-101` | source-verified |
| `manage_manure action:pile` exposed | `tools/manure-storage.ts:32,160-180` | source-verified |
| Windrow not in `MANURE_STORAGE_KINDS`/profile/duty tables | `:85-89`; `manure-application.ts:37`; `waste-system.ts:552` | **M-06** — source-verified |

**Trace:** `TOOL_REGISTRY` → `manage_manure` → `buildCompostPile` → `extendedSystems.manureStorage.windrows` → `assertManureStorageState`.

**Findings:** [M-06](../findings-and-fixes.md).
