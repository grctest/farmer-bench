# Stage 6 - Partial probe

**Question:** publish a bundle with one section removed via `--collect --base`; does the
release block?

Operator constraint: no test/benchmark/season runs were executed for this audit. The probe
is traced statically through the exact symbols, which the prompt allows as an alternative
to a fixed-seed run.

## What the docs promise

`lat.md/validity-evidence.md` § *Automated evidence assembly* and
`lat.md/validity.md` § *Publication gates*: a missing section is a failing gate, and
publication requires every gate to pass. `lat.md/validity.md` § *Independent verifiers*:
V1, V3, V9 and V13 fail closed without their verifiers.

## What the code actually does

`bun run validity:gates -- --collect --base base.json` →
`scripts/validity-gates.ts#main` (validity-gates.ts:120-122) → `#runCollection`
(validity-gates.ts:588-709):

1. `normalizeEvidenceBase` folds the base into collector input (validity-gates.ts:435-509).
2. `collectAutomatedValidityEvidence` fills V6/V7/V9/V13 live (validity-gates.ts:666-676).
3. `validityReleaseReport` evaluates every mandatory gate; absent sections are `missing()`
   (gates.ts:508-575).
4. `publishable = report.publishable && verifiersSatisfied && performanceParity.pass`
   (validity-gates.ts:686-687), exit 0 only when publishable (validity-gates.ts:708).

Removing any one mandatory section from the base therefore keeps that gate out of the
evidence object and the report fails it - the release does block. That part works.

## Live-caller chain

`scripts/release.ts#runReleaseWorkflow` → `validity-gates --collect --base
dist/validity-evidence-input.json` (release.ts:140-157) → `runCollection`; the exit code is
the block signal consumed by the release loop (release.ts:291-302).

## What is broken or missing for an AI agent

The probe is supposed to distinguish "complete" from "one section missing". Today it cannot:

- **C1 (Critical):** V6 always fails because the evidence is `static + engine` but the
  verifier is `static` only (validity-gates.ts:654-663; production-verifiers.ts:122;
  gates.ts:948-972). Removing a section changes nothing observable in the V6 verdict.
- **C2 (Critical):** V13 always fails because executed coverage is never collected in
  `runCollection` (validity-gates.ts:681-683; production-verifiers.ts:125-136, 152;
  gates.ts:1108-1122). Every `--collect` run is red regardless of the base.
- **H2 (High):** for V2, V4, V5 and V8 the base *is* the evidence: those gates have no
  verifier hooks (gates.ts:131-162), so a base file can restore a removed section without
  any live check. The probe cannot tell an honest section from a fabricated one.
- **H5 (High):** a base V9 section also suppresses the live secret/payload scan
  (validity-gates.ts:505; production-verifiers.ts:112-119).
- **M2 (Medium):** the base whitelist is v1-v10, so a probe that removes V11, V12 or V13
  cannot be expressed at all (validity-gates.ts:460-471), and a collection artifact that
  contains v13 is rejected on round-trip.
- **M3 (Medium):** adding v10 to the base only turns an absent V10 into a failing one,
  because `runCollection` has no V10 verifier (validity-gates.ts:507, 677;
  production-verifiers.ts:138-155; gates.ts:625-641).
- **H4 (High):** V1 cannot pass in this path even when present: the base merge drops
  `committedRulesHash`/`committedScoringHash` and the script parses no `--rules-hash` or
  `--attempts` (validity-gates.ts:484-495, 512-533; gates.ts:760-828).

## Fixes

- Make the collection path capable of green first (C1, C2), then the removal probe becomes
  meaningful.
- Verify V2/V4/V5/V8 independently (H2), scan secrets regardless of supplied V9 (H5), and
  widen the base whitelist (M2).
- For a true single-section removal probe, add a `--remove <gateId>` option that deletes
  exactly one section from the assembled evidence and prints which gate turned red.

## Verdict

The release blocks, but it blocks on everything: the probe cannot attribute the block to
the removed section, and `--base` can substitute for several sections without proof.
