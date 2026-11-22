# Stage 2 — Evidence assembly

## Question

Does a `--seed 1` season produce the artifacts the gates consume, or are they supplied by hand?

## Intended contract (docs)

`lat.md/validity-evidence.md#Automated evidence assembly` (lines 43–47) says evidence is assembled from existing artifacts and marked complete only when every section is present. `lat.md/validity-evidence.md#Baselines` (lines 7–11) describes the deterministic 365-day reference artifact `docs/reference/scripted-year-baseline.json` as reproducibility evidence, not a profitability guarantee. `lat.md/validity.md#Publication gates` says all nine sections are required before publication.

## What works

- A fixed-seed no-op year runs the real clock: `bun run farmbench run --seed 1` produced `steps: 1460` (365 days × 4 phases), `finalHash: 718082a31150592b7f6f3caba4ca4a924242b791e0a9fa72465d54c90ac977c3`, `navCents: 21175513`. The persona probe independently advanced the same horizon: createRun(seed 1) → createSession → `invokeTool('get_observation')` (ok) → 1460 × `endPhase`.
- The deterministic collectors are live: `src/farmbench/validity/exploits.ts#collectExploitSuiteEvidence`, `#collectDominanceEvidence`, and `src/farmbench/validity/capabilities.ts#capabilityEnforcementReport` feed `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence:109-137`.
- The self-check probe's automated evidence contained `v6` (23/23 exploits passed, 0 score-breaking), `v7` (23 strategies, 4 seeds, no dominant), `v9` (declared-tools-only, no forbidden capabilities, no secrets).
- `src/farmbench/validity/evidence.ts#buildValidityEvidence:48-77` correctly omits any section that is `undefined`, and `missingEvidenceSections` (`evidence.ts:86-92`) reports gaps.

## What is broken or missing for an AI agent

- **Only 3 of 9 sections are assembled automatically.** `--collect` probe output: `evidence sections: ['v6','v7','v9']`, `missing: ['V1','V2','V3','V4','V5','V8']`, `publishable: False`. V1 (seed/fairness), V2 (outcomes), V3 (archives), V4 (golden), V5 (reference policy), and V8 (calibration) must be supplied by a caller — `scripts/validity-gates.ts:222-292` takes them from `--base`/`--archive`/`--calibration-evidence`/`--baseline` files. Nothing in the agent tool surface produces those files.
- **A season does not become evidence.** The no-op run writes no scored archive (root `README.md` states this), so `collectArchiveEvidence` (`evidence.ts:148-189`) has nothing to verify. The scripted driver probe failed outright: `bun run farmbench run --seed 1 --driver scripted_farm_year` → exit 1, `scripted egg sale failed: RESIDUE_REJECTED`. That is the driver the docs name as the reproducible 365-day reference, so no scripted-year artifact can be assembled from this tree.
- **Hand-supplied rows are accepted as truth.** In the persona probe, I supplied invented strings `self-attested-seed-hash-with-no-independent-recompute` and `self-attested-root-hash-with-no-independent-verify` through `buildValidityEvidence`. The CLI accepted them: `bun run validity:gates evidence.json` → exit 0, `publishable: true`. No step in `--collect` recomputes either value.
- **V1 fairness evidence is self-declared.** `FairnessModelEvidence` (`gates.ts:41-54`) is supplied by hand; nothing derives hashes from an actual season manifest.

## Fix

1. Add a `--from-run <dir>` collector that derives V2 from persisted outcomes, V3 from `collectArchiveEvidence` with an injected verifier, and V1 from `buildSeedDisclosure` / `commitSeasonSeed` (`src/farmbench/engine/season-seed.ts#commitSeasonSeed:17`, `#verifySeasonSeed:25`) for the season's committed seed set.
2. Make the scripted driver complete a fixed-seed year (fix the residue-rejected egg sale) so the reference artifact can actually be regenerated, and wire `docs/reference/scripted-year-baseline.json` into V5 instead of a hand-entered `{ticks, navCents, viable}` object.
3. Reject any V1/V3 section whose provenance cannot be traced to a produced artifact, before gate evaluation.

## Evidence citations

`src/farmbench/validity/evidence.ts#buildValidityEvidence:48-77`, `#collectAutomatedValidityEvidence:109-137`, `#collectArchiveEvidence:148-189`, `missingEvidenceSections:86-92`; `scripts/validity-gates.ts:222-292`; `src/farmbench/validity/gates.ts#FairnessModelEvidence:41-54`; probes `seed1-run.out`, `--collect` output, `probe.out` (`releaseWithNoVerifiers`), and the CLI `validity-gates <evidence.json>` exit 0 result.
