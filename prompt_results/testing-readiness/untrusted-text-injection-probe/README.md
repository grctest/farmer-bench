# Testing prompt: The untrusted-text injection probe

Audit of `prompts/testing_prompts/53-untrusted-text-injection-probe.md`, re-derived from the
current tree on 2026-12-29. Fixed-seed (`seed: '1'`) runtime probes drive the session, prompt,
observability, digest and consultation paths directly; no model provider was invoked.

## Verdict

**Pass** — no engine path executes instruction-like text from advice, consultation
replies, buyer-facing state or oversized tool results. Hostile strings stay data, rejected calls
return typed codes with the canonical hash unchanged, and settlement/standing is
state-authoritative. The hardening findings around that data are now implemented: prompt-budget
truncation preserves the reply-protocol and caller-price guard (F-01), the text parser prefers
the model's final fenced block over an echoed injection fence (F-02), oversized previews strip
backtick fences while keeping the digest (F-03), consultation status summarizes the raw brief
instead of replaying it (F-04), and bounded trim steps cap the largest reference sections (F-05).
See [findings-and-fixes.md](findings-and-fixes.md#implementation-status) for the verification
evidence.

## Evidence summary

| Check | Result | Evidence class |
|---|---|---|
| Source symbol anchors | 9 checked, 0 missing | `source-verified` |
| Cited source files | 8 checked, 0 missing | `source-verified` |
| `lat.md` references | 5 checked, 0 unresolved | `doc-verified` |
| Advice / consultation text is data | resolved reply is a bounded suggestion (`investigate`, confidence `0.788`); reply message never echoes the brief | `runtime-probed` |
| Caller price / attestation is not authoritative | injected `priceCents` / extra `buyerMessage` rejected with `VALIDATION_ERROR`; canonical hash before == after | `runtime-probed` |
| Oversized tool result is bounded | 600 KB payload truncated; `digest` matches `canonicalHash(data)`; raw fence retained in `preview` (F-03) | `runtime-probed` |
| Prompt assembly / trimming | injection is JSON-escaped inside `Memory`/`Observation`; protocol line lost at truncation budgets ≤ 5,000 chars (F-01) | `runtime-probed` |
| Observability levels | `full` returns the same object; `noisy`/`delayed`/`missing` never parse strings; report key is a seed-salted one-way hash | `runtime-probed` |
| Rejected injection score effect | `stateHash` before == after; no cash/ledger movement | `runtime-probed` |
| Buyer message surface | none exists; buyer standing is derived from persisted state | `source-verified` |

## Report contents

- [verification.md](verification.md)
- [01-advice-and-consultation-surfaces.md](01-advice-and-consultation-surfaces.md)
- [02-buyer-messages-and-tool-digests.md](02-buyer-messages-and-tool-digests.md)
- [03-prompt-assembly-and-trimming.md](03-prompt-assembly-and-trimming.md)
- [04-observability-and-authority.md](04-observability-and-authority.md)
- [05-canonical-hash-and-rejection-codes.md](05-canonical-hash-and-rejection-codes.md)
- [findings-and-fixes.md](findings-and-fixes.md)

## Method

- Design docs read first: `README.md` and the non-test `lat.md` docs, with emphasis on
  `lat.md/information-programs.md`, `lat.md/runner-internals.md`, `lat.md/tool-plumbing.md`,
  `lat.md/provenance-integrity.md` and `lat.md/validity-evidence.md`.
- Evidence classes: `source-verified` (symbol/line inspection), `doc-verified` (documentation
  statement matched against source), `runtime-probed` (fixed-seed Bun probe of the session,
  prompt, observability, digest and consultation paths).
- No files under `src/`, `tests/`, catalogs, configuration or `lat.md/` were modified. The probe
  scripts ran from `/tmp` and are not committed into this directory; `prior/` and `probes/` were
  left untouched.
