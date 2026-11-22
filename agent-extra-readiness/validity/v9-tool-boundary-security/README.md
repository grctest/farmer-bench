# V9 tool-boundary security farmer — audit index

This folder records one FarmBench audit prompt executed against the current tree: **does the V9 evidence record come from tool-boundary and seed-disclosure checks that can actually fail a release?** The persona is an agent running a full 365-day season through the public dispatcher with `--seed 1`, treating every documented guarantee as suspect until a live caller and an observable effect exist.

Scope is narrow: validity/security evidence, the tool boundary, the four-phase clock, and the public tool surface. Farm profitability, home life, succession, nutrient tech trees, marketing, and livestock systems are out of scope except where a boundary or disclosure rule changes them.

## Documents

| File | Stage | Question |
|---|---|---|
| [01-orientation.md](01-orientation.md) | 1 — Orientation | Do the docs tell the agent what V9 must prove? |
| [02-declared-surface.md](02-declared-surface.md) | 2 — Declared surface | What do `providerVisibleTools()` and `exportToolSchemas()` really expose? |
| [03-boundary-measurement.md](03-boundary-measurement.md) | 3 — Boundary measurement | Can `measureToolBoundary` detect an undeclared tool? |
| [04-secret-scan.md](04-secret-scan.md) | 4 — Secret scan | Does `secretExposureScan` find a real credential in a public payload? |
| [05-v9-record.md](05-v9-record.md) | 5 — V9 record | Is the record measured or stub-sourced? |
| [06-seed-disclosure.md](06-seed-disclosure.md) | 6 — Seed disclosure | Do disclosure/parity helpers gate any release path? |
| [07-gate-evaluation.md](07-gate-evaluation.md) | 7 — Gate evaluation | Does V9 fail closed on bad security evidence? |
| [08-evidence-settlement.md](08-evidence-settlement.md) | 8 — Evidence and settlement | Can a stub record be published? |
| [findings-and-fixes.md](findings-and-fixes.md) | All | Severity-ranked findings with exact file/symbol fixes |

## Grounding documents (read-only for this audit)

`README.md`; `lat.md/validity.md#Independent verifiers`, `lat.md/validity-evidence.md#Capabilities and disclosure`, `lat.md/public-api.md#Tool envelopes`, `lat.md/design-decisions.md#Gameability resistance`; plus the rest of the non-test `lat.md/` docs. The key architectural claims are:

- Gates must *recompute* evidence, not trust supplied booleans (`lat.md/validity.md#Independent verifiers`).
- Publication requires collected artifacts, not prose (`lat.md/design-decisions.md#Evidence over claims`).
- The tool boundary is the declared/exposed tool list (`lat.md/public-api.md#Tool envelopes`, `lat.md/tools.md#Tool registry`).
- Tool responses are discriminated envelopes `ok`/`code`/`data` (`lat.md/public-api.md#Tool envelopes`).

## Probe log (all executed, none fabricated)

All probes were run with Bun 1.4.4 through the public tool surface / scripts on the current tree. The filesystem was intermittently flaky; probes were retried until the runtime completed. Raw outputs are summarized here and cited by ID throughout the docs.

- **P0 — `bun run scripts/validity-gates.ts --self-check --pretty`** → exit 0; `pass: true`; `capabilities: {declaredToolsOnly:true, forbiddenCapabilities:[], exposedSecrets:[], pass:true}`; `release.publishable: false`; failing gates V1,V2,V3,V4,V5,V8; V9 pass=true with evidence `declaredToolsOnly=true; forbidden=none; secrets=none`.
- **P1 — `bun run scripts/validity-gates.ts --collect --pretty`** → exit 1; `missing: [V1,V2,V3,V4,V5,V8]`; `v9: {declaredToolsOnly:true, forbiddenCapabilities:[], exposedSecrets:[], pass:true}`; V9 pass=true.
- **P2 — seed-1 dispatcher probe** (`createRun({seed:'1'})` → `createSession` → `invokeTool`, 365-day loop, plus direct calls to the named helpers). Observed: 403 provider-visible tools, 403 exported schemas, 0 placeholders, declared==exposed; `measureToolBoundary` detects an injected `__undeclared_probe_tool__` but the real lists are identical; a real secret `sk-probe-REAL-SECRET-9f3a21c7bb` in a public payload is **not** found when `secrets` is omitted (`pass:true`) and **is** found when supplied (`exposedSecrets:[…], pass:false`); a stub V9 record lets V9 pass even with that secret sitting in an unscanned payload; `assertSeedDisclosure`, `buildSeedDisclosure`, and `promptParityGate` all work when called directly; the season completed **1460 ticks / 1464 tool calls / 0 rejected calls**, final NAV 21,175,513 cents, cash 4,590,845 cents, no bankruptcy, and an undeclared tool call was rejected with `UNKNOWN_TOOL`.
- **P3 — CLI stub-evidence probe**: an evidence JSON whose only V9 content is `{declaredToolsOnly:true, forbiddenCapabilities:[], exposedSecrets:[]}` plus a `publicPayloadNote` containing the real secret string → `V9 pass=true`, `publishable=false`.
- **P4 — phase diagnostic**: `end_phase` ×3 advances `day 1 → day 2 morning/reflection`; `end_day` clears reflection; a 4th `end_phase` in reflection is rejected `PHASE_NOT_ALLOWED`. Confirms the four-phase clock and phase-gated dispatcher are live.

## Headline result

The 365-day tool loop works (P2/P4). The V9 security record does **not** prove what the docs claim: the self-check headline uses a bare `declaredToolsOnly: true` stub (P0), secret scanning is never given real values or public payloads in any production caller (P2 stage 5), the declared/exposed comparison is a tautology because both lists derive from `providerVisibleTools()` (P2 stage 2–3), the seed-disclosure and prompt-parity helpers have no release caller, and the release workflow never runs the validity gates at all. See [findings-and-fixes.md](findings-and-fixes.md).
