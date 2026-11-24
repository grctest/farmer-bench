# Stage 1 — Orientation (verification-ready, v4)

Inspection posture is partly visible; the payloads that would make it actionable are still missing.

**Works.** `get_chain_audit` (`src/farmbench/tools/registry/foundation.ts:96`) returns the four-chain duty roll-up, `get_records_status` (`src/farmbench/tools/registry/records.ts:60`) reports `coveragePct` and `due`, and `verify_field` results carry finding/outcome data.

**Still broken.** `buildObservation` exposes no duty dues, audit-row status or check outcomes (VRF-7); `get_records_status` still omits `limit` from its provider-facing schema even though `limit` is a global validation key (`src/farmbench/tools/input-schema-fallbacks.ts` `all` contains `limit`, but `get_records_status` is absent from the `tools` map; VRF-8). No `get_verification_status`/`get_conduct_profile` tool exists (VRF-5). Source-verified, runtime not re-probed for the full observation snapshot.
