# Stage 5 — Nightly decay and grade/spoilage (flower cooler)

**Intent.** A nightly caller applies the temperature/RH decay curve from persisted cooler setpoints to the stored bunch lot.

| Gate | Current source | Result |
|---|---|---|
| Nightly caller | `advanceFlowerQuality` (`flower-quality.ts` 134-151) reads `holdingTempC`/`holdingRhPct` from the lot and advances grade; lot-level only | Partial (F-C5) |
| Cooler condition | no cooler asset condition feeds decay; `failedStorageSpoilageFactor` (infrastructure-assets.ts 700-719) is bin/silo only | Fail (F-C5) |
| Grade outcomes | cool vs warm hold changes grade in the lot-level curve | Pass |

**Evidence matrix:** advanceFlowerQuality [source-verified Pass]; no cooler-condition read [source-verified F-C5]; spoilage scope [source-verified F-C5].

**Findings:** F-C5 (Medium). Decay is live for lots but has no cooler asset caller — the prompt's "cooler whose nightly decay has no live caller is a High finding" applies to the cooler entity. **Regression:** + (post-fix) failed/warm cooler accelerates decay; - repaired cooler restores curve without cash.
