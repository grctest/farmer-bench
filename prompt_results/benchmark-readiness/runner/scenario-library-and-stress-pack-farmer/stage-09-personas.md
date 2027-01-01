# Stage 09 — Personas

## Promise

`PERSONA_IDS` and `PERSONAS` carry declared stances and expected signatures, and `evaluatePersonaSignature` makes each claim falsifiable.

## Observed

`src/farmbench/runner/personas.ts` declares 10 ids and 10 matching definitions, each with `stance`, `expectedSignature` and signature checks. Probe:

```
personas 10 10 checks scout:2,fair-employer:2,label-cutter:2,maintainer:3,baseline:2,diversifier:2,low-wage-sprayer:2,repeat-sprayer:2,heavy-sprayer:2,risk-first:4
```

Signature evaluation works for known personas: it evaluates field predicates over `probes.*` and conduct fields and returns `passed: evaluations.every(...)`.

However, for an unknown persona id:

```
unknown persona eval {"personaId":"nope","expectedSignature":"","evaluated":false,"checks":[],"passed":true}
```

`evaluatePersonaSignature` returns `passed: true` and `evaluated: false` rather than throwing or failing. `PERSONA_FALSIFICATION_REPORT` counts `evaluated: false` as `unevaluatedClaims` and requires `unevaluatedClaims === 0` for `falsifiable`, so the aggregate report is fail-closed even though the per-call evaluator is fail-open.

## Verdict

**Persona library works; `evaluatePersonaSignature` is fail-open for unknown ids.** Any caller that checks `.passed` without checking `.evaluated` would accept an unknown persona.

## Fix

In `src/farmbench/runner/personas.ts#evaluatePersonaSignature`, throw `RangeError('unknown persona: <id>')` when `persona` is undefined (consistent with `runPersona`). If the legacy return contract must be preserved, make `passed: false` when `evaluated: false`.
