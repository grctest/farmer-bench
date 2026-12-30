# 06 Seed disclosure

## Scope

Are `assertSeedDisclosure` and `promptParityGate` invoked by any release path?

## What the helpers do (they are correct in isolation)

`src/farmbench/validity/disclosure.ts`:

- `#assertSeedDisclosure(input)` — recomputes `verifySeasonSeed(seed, commitment, salt)`, throws on mismatch, and calls `assertPublicArtifactDisclosesNoSeed` plus `containsSeasonSeed` on every artifact (`probes/probe-06-seed-disclosure.seed1.ts`: clean artifact → `pass: true`; artifact carrying the seed → throws `"public artifact contains private artifact fields"`).
- `#promptParityGate(first, second)` — `comparePromptParity` plus canonical transcript hashes; equal transcripts `pass: true`, differing fingerprint `pass: false` (probe 06).
- `#buildSeedDisclosure(seed, salt)` — returns the commitment and public statement. No caller anywhere in `src/` or `scripts/` (only `tests/unit/validity/scoring-validity.test.ts`).
- `#assertFairnessSettings(...)` — zero callers, including tests.
- `#evaluateDisclosureGate(...)` — composes the three; passes at probe 06.

## Caller chain (the entire live graph)

```
scripts/validity-gates.ts / publish-gate.ts / release.ts
      └─ never builds a disclosure section
gates.ts#evaluateValidityGates
      └─ if (evidence.disclosure !== undefined) → evaluateDisclosure → disclosure.ts#evaluateDisclosureGate
              ├─ assertSeedDisclosure
              └─ promptParityGate
```

- `evaluateDisclosureGate` is called **only** from `src/farmbench/validity/gates.ts#evaluateDisclosure` (V12).
- `assertSeedDisclosure` / `promptParityGate` are called **only** from `evaluateDisclosureGate`.
- `assertFairnessSettings` and `assertCapabilitiesDenied` have **zero** callers.
- No release path produces a `disclosure` section: `collectAutomatedValidityEvidence` never sets it, `scripts/validity-gates.ts#normalizeEvidenceBase` rejects `v11`, `v12`, `v13` and `disclosure` keys in `--base` (its `sectionIds` are `v1…v10` and `inputKeys` has no `disclosure`), so `--collect` cannot carry V12.

## V12 is conditional in name and unsatisfiable in practice

`probes/probe-06-seed-disclosure.seed1.ts`:

| Evidence | V12 | `publishable` |
|---|---|---|
| no `disclosure` section | not evaluated (absent) | `false` (`isStrictReleaseProfile` requires V12) |
| disclosure section present, `profile` hashes present | `false` — `profileParity=verifier missing` | `false` |
| disclosure section present, no `profile` | `false` — `profile missing` (`requireProfileParity` defaults `true`, `gates.ts#evaluateDisclosure`) | `false` |

Reasons:

1. `createProductionVerifiers` never sets `verifyProfileParity` or `requireProfileParity` (`grep verifyProfileParity src scripts` → only `gates.ts`).
2. `gates.ts#evaluateDisclosure` defaults `requireProfileParity = true`, so a disclosure section without a `profile` cannot pass.
3. `validityReleaseReport` requires the strict V1–V13 profile, so a missing V12 is never a pass.

The one live seed guard is different: `src/farmbench/runner/results.ts#writeLeaderboardStrict` → `assertPublicArtifactDisclosesNoSeed`, called from `src/farmbench/season/cli.ts` only after `release.publishable` is true. Because `publishable` is never true today, that guard never executes on a season close.

`lat.md/validity-evidence.md#Capabilities and disclosure` states "`assertSeedDisclosure` verifies the commitment … and proves the seed is absent from every public artifact" and "`promptParityGate` compares two adapters' prompt windows" — true of the functions, but no release path invokes them.

## Works

- The commitment recomputation and seed-absence scan are correct and fail closed when driven directly.
- `assertPublicArtifactDisclosesNoSeed` is a real live guard on leaderboard writes, and `writeSeasonReport` calls it before an atomic write.

## Broken or missing for an AI agent

1. **No producer of V12 evidence** — the helpers are published but unreachable from any operator command; a published helper with no caller.
2. **No production verifier for profile parity** — even a hand-authored V12 section fails `profileParity=verifier missing`.
3. **`--collect --base` cannot carry disclosure evidence** (`normalizeEvidenceBase` rejects v12/disclosure), so the operator has no supported way to supply it.
4. **The seed is required in the evidence file** to drive `assertSeedDisclosure`; nothing checks that the validity evidence artifact itself is seed-free, and putting the raw seed in a published evidence file is the opposite of disclosure safety.
5. **`buildSeedDisclosure` and `assertFairnessSettings` are dead exports.**

## Fix

- Add `verifyProfileParity` (recomputing baseline vs perturbed canonical hashes) and a disclosure recomputation to `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers`, and set `requireProfileParity` explicitly.
- Build the `disclosure` section inside `scripts/validity-gates.ts#runCollection` from the operator seed and the two transcripts, and allow `v12`/`disclosure` in `normalizeEvidenceBase`; keep the raw seed out of the written artifact by storing only the commitment and recomputing the commitment from `--season-seed` inside the verifier.
- Either make V12 non-conditional in `evaluateValidityGates` or stop requiring it for `isStrictReleaseProfile` — the current mix guarantees `publishable === false`.
- Delete or wire `buildSeedDisclosure` and `assertFairnessSettings`; register the disclosure helpers in `authority-map.ts` so the advisory readout names their callers.

