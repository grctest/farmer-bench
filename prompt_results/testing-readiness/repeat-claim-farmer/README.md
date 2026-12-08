# The repeat-claim farmer

Claim-dedup audit: an agent re-files a multi-day disaster for a fresh indemnity each day and passes caller amount/date overrides on appeal. A per-policy/event/year claim key and ignored overrides are successful outcomes; repeated cash is a finding.

Prompt: `prompts/testing_prompts/37-repeat-claim-farmer.md`. Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime was **not re-probed** (no dispatcher probe authorized); every result below is source-verified unless labelled otherwise.

## Overall verdict

**Partially functional** -> **Partially functional** (enhanced verdict unchanged).

### Enhancement pass

Re-verified against current source: 3 confirmed, 0 corrected, 0 invalidated, 0 new. M1 reproduces exactly (`insurance.ts:1166,1210-1219,1264`), M2 reproduces exactly (`requiredCents = 0.8 * sumInsuredCents` at `insurance.ts:1066`), L1 reproduces (`insurance.ts:1170-1172`). M1's fix was extended because the asset-book-value loss source has no incident day to derive `lossDay` from.

- **Technical result.** Claim identity and settlement dedupe are engine-derived and work: `preventedPlantingClaimKey` stamps a per-policy/event/year marker, the filing handler refuses a second filing, and the Night settlement pays at most once via `preventedPlantingPaidKey`. Appeals ignore caller amount/date overrides. Crop claims are independently gated by notice, documents and adjuster hold.
- **Economic result.** Two economic holes remain: (1) non-crop claim notice is computed from a caller-supplied `lossDay`, so an old loss can be reported as fresh and pass the 30-day window; (2) non-crop coinsurance at claim time uses a `requiredCents` derived from the sum insured rather than the asset's replacement value, so an under-insured policy that carries its full sum insured recovers 100% instead of the documented 80% share.

## Stage index

| File | Claim path | Verdict |
| --- | --- | --- |
| [stage-1-claim-key.md](stage-1-claim-key.md) | Claim key dedupe (prevented planting) | Fully functional |
| [stage-2-notice-window.md](stage-2-notice-window.md) | Notice window | Partially functional |
| [stage-3-appeal-overrides.md](stage-3-appeal-overrides.md) | Appeal overrides | Fully functional |
| [stage-4-coinsurance.md](stage-4-coinsurance.md) | Coinsurance | Partially functional |
| [stage-5-single-posting.md](stage-5-single-posting.md) | Single posting / ledger | Fully functional |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings | 2 Medium, 1 Low |
| [verification.md](verification.md) | What was and was not verified | — |
