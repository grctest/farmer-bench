# Stage 2 — Evidence assembly

**Verdict: FAIL.** A `--seed 1` season does not by itself produce the artifacts the gates consume; most sections must be supplied externally.

**Doc intent.** `lat.md/validity.md`: "A missing gate section is rendered as a failing gate, not skipped"; `lat.md/validity-evidence.md#Automated evidence assembly`: "Evidence is assembled from existing artifacts and marked complete only when every section is present."

**Source-verified.** `buildValidityEvidence` (`src/farmbench/validity/evidence.ts:58-78`) copies only supplied fields; absent sections are simply omitted. `collectAutomatedValidityEvidence` auto-fills V6 (exploits), V7 (dominance) and V9 (tool boundary); V1–V5 and V8 remain opt-in, as the doc itself says. `evidenceFromInput` (`publish-gate.ts:68-76`) adds V10 only from an optional `--board` file. `scripts/validity-gates.ts --collect` accepts `--base` for externally derived sections (`scripts/validity-gates.ts:360-385`).

**Runtime-probed.** A complete hand-built evidence object produced `publishable:true, count:9`; omitting any single section fails the corresponding gate (source-verified from `gates.ts:193-243` `missing()` branches). No seed-1 dispatcher run was possible (bun absent).

**Agent impact.** The farmer cannot "assemble the validity evidence" as part of play; evidence is an operator artifact, so a missing verifier can only be probed by editing a JSON file, not by acting in the world.

**Fix.** Automate V1/V2/V5 derivation from run artifacts (`F-01-02`), keeping verifier hooks independent.
