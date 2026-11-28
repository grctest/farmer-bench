# Step 1b — Barrel-to-manifest comparison

Evidence: **[RT]** + **[ART]** + **[SRC]**.

| Surface | Live (barrel gate) | Manifest (committed) | Delta |
|---|---|---|---|
| Root | 1011 | 1008 | **+3** |
| Engine-only | 671 | n/a (manifest is root-only) | — |
| Ops | 163 | n/a | — |

Generator: `scripts/generate-api-manifest.ts#manifest` imports only `index.ts`; `api:check` re-derives and compares against the checked-in JSON. The current failure therefore reflects root-export growth, not a fingerprint formatting issue. [SRC]

`lat.md/code-quality-improvements.md:41` states the manifest pins 1,008 exports. That number matches the committed artifact but not the live barrel set; after regeneration the doc must be updated to the new verified count in the same change. [ART] + [SRC]

The previously reported "ops deletion can bypass both gates" path is closed: `check-api-barrels.ts:44` computes `opsMissing = difference(rootKeys, opsKeys)` and fails when a root ops-facing name is absent from `ops-surface.ts`. [SRC] + [RT]
