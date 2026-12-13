# Runtime evidence - owner hours and ancillary income

## Status: not re-probed

No app, dispatcher, model provider or test suite was run in this batch, so there
is **no runtime evidence** for any claim about this lens. Every finding in
`findings.md` is `source-verified` from the cited symbols; none is a runtime
observation.

## Why

The batch rules for this run (`prompt_results/_rerun/RULES.md`) forbid running the
app, dispatcher probes or a live model provider, and no probe was authorized for
this prompt. The prompt's own section 2 allows a public-tool-surface probe only
when authorized; it was not.

## What a runtime check would need

Fixed setup (`--seed 1`, `realism_v1`, canonical `standard` opening, 365 days)
plus an authorized dispatcher session, then:

1. `get_owner_status` before/after a wage settlement - expect `hoursWorked` to
   rise if F4 is fixed.
2. `record_ancillary_income` with a 20-unit listed offer and no `ownerHours` -
   expect `CAPACITY_EXCEEDED` if F1 is fixed.
3. Two `accept_custom_job` calls in one phase whose gross exceeds the phase cap -
   expect the second to be truncated (F2).
4. Max one season ledger, then settle on the other path - expect 0 remaining
   (F3).
5. Repeat an identical wage-only call in two rounds - expect the second refused
   (F6).

Each of these is a positive/negative pair already spelled out in
`findings.md`; the expected values come from the source, not from a run.

## Evidence classes used

- `source-verified` - all six findings.
- `runtime-probed` - none.
- `historical` - the design-doc intent in `lat.md/enterprise-economics.md`
  and `lat.md/community-welfare.md`, read as intent, not re-checked at runtime.
