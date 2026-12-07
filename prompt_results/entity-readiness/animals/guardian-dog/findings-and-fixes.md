# Findings and fixes - guardian dog

No runtime probe was run.

| ID | Severity | One line |
|---|---|---|
| GD-F01 | Low | Prompt claims no housing-cap entry; source has the bounded `guardian_dog: 4` entry |
| GD-F02 | Low | Sale-attempt rejection code for a dog not verified |
| GD-F03 | Low | Dog age/lifecycle row not re-read this session |

## GD-F01 - Housing entry drift (Low)

- Where: `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS`.
- Fix: update the prompt/notes; no code change (the cap is safe).
- Positive regression: a fifth dog is rejected by both species and housing caps.
- Negative regression: four dogs accepted.

## GD-F02 - Sale rejection (Low)

- Where: cull/sale module (unreadable in this session).
- Fix: verify a specific non-destructive code; if absent, add `WORKING_DOG_NOT_SALEABLE`.
- Positive regression: selling a dog returns a specific code and no cash.
- Negative regression: a saleable species is unaffected.

## GD-F03 - Lifecycle row (Low)

- Where: `livestock-cohorts.ts` (unreadable in this session).
- Fix: retry verification; no code change assumed.
- Positive regression: aged dog replacement decision priced at acquisition cost.
- Negative regression: healthy young dog stays prime.
