# Stage 6 — Provider keys

## Documented contract

`lat.md/operator-dashboard.md#Provider keys` and `#Provider configuration` say `PROVIDER_KEY_IDS` is the closed vocabulary (`openrouter`, `opencode`), keys seed from `OPENROUTER_API_KEY`/`OPENCODE_API_KEY`, dashboard edits persist to `provider-keys.json` with owner-only permissions, deletions are remembered so a stale env var cannot restore them, and the browser only sees configured state/mask/source. `ProviderModelCatalog` caches discovery for `PROVIDER_MODEL_CACHE_TTL_MS` (5 min), shares one in-flight request, and lets a manual refresh bypass the cache once.

## What works

- `src/_elysia/app/src/provider-keys.ts#PROVIDER_KEY_IDS` is a closed tuple; `ProviderKeyStore.open` validates env/file, `maskProviderKey` keeps only the last four, `views()` returns `{configured, masked, source}` only, `set`/`remove` bump `revision()`, and `applyToEnvironment`/`settingsFor` feed jobs/routes.
- `persist` writes to a temp file with mode `0o600`, renames, and `chmod(0600)`.
- `src/_elysia/app/src/provider-models.ts#createProviderModelCatalog` caches by `cacheKey` for `PROVIDER_MODEL_CACHE_TTL_MS`, dedupes in-flight calls, and bypasses the cache on `refresh: true`.
- Probe (`/tmp/operator-probe.ts`): stored `sk-or-TESTVALUE…` → `views()` = `openrouter {configured:true, masked:"****3456", source:"dashboard"}`, file mode `600`, key absent from the view JSON (and only the raw stored file holds it).
- Probe: model catalog load count was `1` for two loads, `2` after advancing the TTL, `3` after a manual refresh.
- Probe through real `createServerApp`: `/api/config` did not contain the raw key and reported `masked:"****3456"`.

## Broken or missing

- No defect found. `ProviderKeyStore` throws on malformed key values; `routes/config.ts` maps these to `BAD_REQUEST` and never echoes the value.
- Informational: `ProviderKeyStore.secrets()` is the live secret list used for logger redaction; `set()` appends to it but `remove()` does not drop the old secret (safe direction, retains redaction).

## Fix

- No required fix. Optional: drop `secretValues` on `remove()` when no stored key matches, keeping log redaction for in-flight usage.
