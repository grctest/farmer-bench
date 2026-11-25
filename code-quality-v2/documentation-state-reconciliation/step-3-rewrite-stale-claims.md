# Step 3 — Rewrite stale claims (proposed text only)

This document records **proposed** replacement prose. Nothing here was applied: source, tests, configs, `lat.md/`, and `README.md` remain untouched. Each item gives the exact file/line, the current substring, the proposed substring, and why. Implementation is a separate, explicitly authorized follow-up.

## P-1 — README.md:3, published profit figures

- **Before:** `(seeds 1–3: −478,835 / +945,707 / +1,469,650 cents)`
- **After:** `(seeds 1–3: −470,673 / +883,993 / +1,511,275 cents, per \`docs/reference/scripted-year-baseline.json\`)`
- **Why:** The committed artifact has these three values; `reference:check` passes against them, so the README is the stale side. Verified by reading the JSON and by `bun run reference:check`.

## P-2 — README.md:50, golden-update enforcement

- **Before:** `The golden update gate checks both requirements on pull requests.`
- **After:** `\`scripts/check-golden-updates.ts\` implements both checks when invoked explicitly (\`--base <ref> --head <ref>\`); it is not yet wired into \`bun run check\` or repository CI, so pull-request enforcement remains a planned integration.`
- **Why:** The script exists and implements both checks, but no `package.json` script or CI workflow invokes it. The current sentence overstates automation.

## P-3 — README.md:44, N×M workflow

- **Before:** `but provider adapters are not yet integrated into a complete N×M evaluation workflow.`
- **After:** `but the CLI does not yet drive a complete published N×M evaluation workflow: \`season\` accepts repeated \`--seed\`/\`--model\` and \`--runs\`, while end-to-end publication still requires assembling and verifying evidence explicitly.`
- **Why:** The old wording implies the CLI cannot stage a matrix; `season/cli.ts:79,545` proves it can. The remaining gap is the protocol/publishing workflow, not the flags.

## P-4 — lat.md/validity.md:3,9,11, gate count

- **Before (line 3):** `V1–V9 gates`
- **After (line 3):** `V1–V10 gates (V10 applies when ranking evidence is supplied)`
- **Before (line 9):** `Nine gates (V1–V9) cover fairness, completion, archives, scoring, feasibility, exploits, dominance, calibration and security;`
- **After (line 9):** `Nine always-on gates (V1–V9) cover fairness, completion, archives, scoring, feasibility, exploits, dominance, calibration and security; a tenth gate (V10, ranked sample sufficiency) is evaluated when ranking evidence is supplied;`
- **Before (line 11):** `[[src/farmbench/validity/gates.ts#ValidityGateId]] names V1–V9`
- **After (line 11):** `[[src/farmbench/validity/gates.ts#ValidityGateId]] names V1–V10`
- **Why:** `gates.ts:17-27,174-185,187,240-242` includes V10 and says "V1-V9 plus V10 when ranking evidence is supplied". `remediation-state.md:9` already documents V10, so the graph contradicts itself.

## P-5 — lat.md/validity-evidence.md:5, evidence feed

- **Before:** `See [[validity#Publication gates]] for how evidence feeds V1–V9.`
- **After:** `See [[validity#Publication gates]] for how evidence feeds V1–V9 and the conditional V10 ranked-sample gate.`
- **Why:** Same V10 drift; keeps the existing wiki link intact.

## P-6 — lat.md/validity-evidence.md:11, baseline figures

- **Before:** `(−478,835 / +945,707 / +1,469,650 cents profit)`
- **After:** `(−470,673 / +883,993 / +1,511,275 cents profit)`
- **Why:** Identical artifact drift as P-1. The rest of the paragraph (floor, bidirectional flag check) remains accurate.

## P-7 — lat.md/scoring.md:23, gate description

- **Before:** `The V1–V9 publication gates in [[src/farmbench/validity/gates.ts#ValidityGateId]] check horizon, fairness evidence, outcome handling, and basis consistency before any leaderboard counts.`
- **After:** `The V1–V9 publication gates plus the conditional V10 ranked-sample gate in [[src/farmbench/validity/gates.ts#ValidityGateId]] check horizon, fairness evidence, outcome handling, basis consistency and ranked-sample sufficiency before any leaderboard counts.`
- **Why:** The cited symbol now contains V10; the `MIN_RANKED_ATTEMPTS` link in the same sentence already hints at it.

## P-8 — lat.md/agent-readiness.md:77, snapshot figures

- **Before:** `(+945,707 / +1,469,650 cents) and unprofitable on seed 1 (−478,835 cents)`
- **After:** `(+883,993 / +1,511,275 cents) and unprofitable on seed 1 (−470,673 cents)`
- **Why:** Third copy of the stale trio. Direction (seed 1 unprofitable, 2–3 profitable) stays correct.

## P-9 — lat.md/code-quality-improvements.md:27, green-gate snapshot

- **Before:** `All 15 individual gates are green; the full suite has one pre-existing exploit-probe fixture failure unrelated to these changes.`
- **After:** `At the time of that pass, all 15 individual gates were green and the full suite had one pre-existing exploit-probe fixture failure unrelated to those changes; current \`bun run check\` results should be read from a fresh run rather than inferred from this snapshot.`
- **Why:** The current tree has a reproducible leaderboard test failure (see [step 6](step-6-validation.md)); an unqualified "all green" claim invites false trust.

## Out-of-scope proposed text (code comment; NOT applied)

- `src/farmbench/validity/gates.ts:1` — before: `/** Deterministic V1-V9 publication gates evaluated from explicit evidence. */`; after: `/** Deterministic V1-V10 publication gates evaluated from explicit evidence (V10 conditional on ranking evidence). */`. This is a source comment, so it is documented here only and excluded from the in-scope doc edits.
