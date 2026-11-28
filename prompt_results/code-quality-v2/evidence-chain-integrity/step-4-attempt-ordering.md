# Step 4 — Attempt ordering

Evidence: **[SRC]**.

`sealManifestContentHashes:111-118` sorts manifests by `runId` with an explicit UTF-16-style comparison before hashing `{{ runId, hash }}` pairs, so interleaving cannot change the bundle binding. `season/manager.ts#expandSeasonAttempts:77-112` derives attempts in a declared, stable order and `assertUnchangedSeasonSeeds` freezes that order. No finding.

Attempt *normalization* before sealing is otherwise complete except that the per-attempt hash projection itself still includes environment-dependent fields (finding 1); ordering is not the cause.
