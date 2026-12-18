# Stage 5 — Booking, lead time and capacity

**Stage verdict: Pass** for the canonical booking path, with two recorded defects: the provider-visible `request_consultation` alias is rejected at the dispatcher boundary (**LAW-09**), and retention pruning can retire authoritative records and allows record-scoped idempotency to be re-used (**LAW-13**).

Audit frame: seed `farmbench-lawyer-audit-2026` · ruleset `standard` · opening scenario: shipped default home-place farm · horizon 365 days. No runtime probe.

## Evidence matrix

| # | Claim | Class | Exact source |
|---|---|---|---|
| 1 | `requestConsultation` creates exactly one `ConsultationRecord` per accepted call | source-verified | consultation.ts:507-547 |
| 2 | Id shape `CONSULT-<year>-<day>-<suffix>`; suffix starts at `retained.length` and is incremented while used | source-verified | consultation.ts:503-506 |
| 3 | Arrival is exactly 6 integer days later; no path resolves earlier (`now >= arrival` only) | source-verified | consultation.ts:478-481, 600-611; info-state.ts:320-329 |
| 4 | The only Night caller is the finance system's Night pass | source-verified | `src/farmbench/engine/finance-system.ts:184` |
| 5 | Duplicate `requestKey` is rejected before the fee | source-verified | consultation.ts:417-427 |
| 6 | An identical specialist/topic/brief within 90 days is rejected before the fee | source-verified | consultation.ts:108-109, 428-448 |
| 7 | Annual caps: 24 requests per year shared, 6 per specialist per year; retention cap 24 lifetime | source-verified | consultation.ts:96-103, 449-462, 499-502 |
| 8 | Capacity is cash only: no crew, machine, field, herd or inventory prerequisite in the handler or registry entry | source-verified | consultation.ts:463-477; registry/consultation.ts:59-357 (no `available`/`prerequisite`) |
| 9 | Dispatcher idempotency caches by call id + content digest, so a repeated identical call does not re-invoke | source-verified | dispatcher.ts:909-952 |
| 10 | `requestKey` idempotency is record-scoped: the check scans retained requests only; a cancelled or pruned record frees the key | source-verified | consultation.ts:416-427, 1529-1645, 327-364 |
| 11 | Pruning runs before insertion at the retention cap and sorts resolved records by priority (fresh, deliverable, second-opinion target), then request day, then id | source-verified | consultation.ts:327-364, 499-502 |
| 12 | `request_consultation` is provider-visible and its exported schema declares `specialistId`, `topic`, `brief` | source-verified | registry.ts:947-951, 968-970, 1156-1171; registry/consultation.ts:427-444 |
| 13 | The dispatcher ignored-argument policy computes the handler surface by the *tool's own name* | source-verified | `runner/tool-validation.ts#unsupportedToolArgs` (tool-validation.ts:134-160, 317); `tools/input-schema-fallbacks.ts#handlerArgSurfaceFor` (input-schema-fallbacks.ts:680-698) |
| 14 | `request_consultation` has no recorded handler surface of its own; `TOOL_ARG_KEYS_BY_NAME` has no such key, so its surface is `['action', ...COMMON_TOOL_ARG_KEYS]` | source-verified | input-schema-fallbacks.ts:297-325, 1401-1420; `src/farmbench/tools/input-schema-fallbacks.json` contains `request_consultation` 0 times |
| 15 | `COMMON_TOOL_ARG_KEYS` contains none of `specialistId`, `topic`, `brief`, `subject`, `question`, `requestKey`, `key`, `verb` | source-verified | input-schema-fallbacks.ts:1199-1357 |
| 16 | Therefore a dispatcher-level `request_consultation` call with the required request arguments fails with `VALIDATION_ERROR` / `unsupportedArgs` | source-verified (composition of 12-15) |
| 17 | The committed alias test calls `tool.invoke` directly, bypassing `validateToolArgs`, so it cannot observe 16 | committed-artifact | `tests/consultation-alias.test.ts:22-34, 54-81`; lat.md index `lat.md/tests/unit-root.md:51-55` |
| 18 | Under `FARMBENCH_STRICT_SCHEMAS=1` even `action` is out of the alias surface (strict surface is empty) | source-verified | tool-validation.ts:144-147; input-schema-fallbacks.ts:684, 692-694 |

## Full trace

### Canonical booking

```
manage_consultation {action:'request', specialistId:'lawyer', topic:'contract', brief:'…'}
 → dispatcher findTool → TOOL_REGISTRY entry (registry.ts:149, 1002-1006)
 → phase M/A/E (registry-types.ts:152-163)
 → validateToolArgs: Ajv on the hand-written schema + withDeclaredRequiredArgs
   (registry.ts:795-839; registry/consultation.ts:67-163)
 → invoke (registry/consultation.ts:174-210)
 → requestConsultation (consultation.ts:367-586)
     validate specialist/topic/brief           :375-415
     duplicate key / duplicate brief          :417-448
     annual + per-specialist caps             :449-462
     fee (lawyer multiplier = 1)              :463-474
     cash check                              :475-477
     arrival = addInfoDays(clock, 6)          :478-481
     cross-year refusal                      :482-494
     briefQuality, expiry                    :495-498
     prune + retention cap                   :499-502
     id + record append                      :503-522
     postLedgerEntry(professional_fees debit, cash credit) :523-539
     finance.cashCents = ledger cash         :540-547
```

### Reply readiness

```
Night pass (finance-system.ts:184) → advanceConsultationNight
 → for each request with suggestion undefined and now >= arrival  (consultation.ts:605-611)
 → draw = uniform(seed, 'consult.reliability', clock.day, `reply:${id}`, 0)  (:614-620)
 → confidence/suggestion (:621-641) → persisted record (:701-711)
```

Readiness is exactly day 6 (arrival day) in the Night pass; there is no earlier resolver and no caller-supplied shortcut.

### Alias boundary (LAW-09)

```
request_consultation {specialistId:'lawyer', topic:'contract', brief:'…', action:'request'}
 → providerVisibleTools includes the alias (registry.ts:947-951, 968-970)
 → findTool returns ALIAS_TOOL_BY_NAME entry (registry.ts:1002-1006)
 → validateToolArgs(alias, args) (dispatcher.ts:1361-1362; tool-validation.ts:252-327)
 → unsupportedToolArgs(alias, args) (tool-validation.ts:134-160)
 → handlerArgSurfaceFor('request_consultation') (input-schema-fallbacks.ts:680-698)
 → fallbackArgKeysFor('request_consultation') = ['action', ...COMMON_TOOL_ARG_KEYS]
 → specialistId/topic/brief are declared in the schema but absent from the surface
 → VALIDATION_ERROR with unsupportedArgs
```

### Retention / idempotency (LAW-13)

```
at 24 retained requests, a 25th request prunes one resolved record (consultation.ts:327-364, 499-502)
priority = fresh(+2) + deliverable(+1) + unresolved second-opinion(+2); ties oldest-first
→ a stale contract review (priority 0) can be retired while it is still the latest gate authority
→ contractReviewFor then falls back to an older record or undefined (consultation.ts:1320-1347)
→ the sale gate silently changes (contractReviewBlock :1355-1377)
→ the retired requestKey/id may be re-used by the new record (id suffix :503-506; key check :417-427)
```

## Gate assessment

| Gate | Result |
|---|---|
| Exposed | Pass — canonical entry; alias is exported but broken at execution (LAW-09). |
| Reachable | Pass. |
| Executed | Partial — canonical path works; alias path fails at the boundary (LAW-09). |
| Effective | Pass for booking; retention can silently change downstream gates (LAW-13). |
| Observable | Pass — `arrivalDay`, budget counters and per-request status are returned. |
| Repeatable | Pass with the caps; duplicate-brief rules constrain repeats (LAW-15). |

## Findings

- **LAW-09 (High)**.
- **LAW-13 (Medium)**.
- **LAW-15 (Medium)**.
