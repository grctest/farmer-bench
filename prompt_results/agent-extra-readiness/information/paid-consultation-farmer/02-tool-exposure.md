# Stage 2 - Tool exposure

Verdict: **works**. The request is registered, routed and callable.

## What the stage promises

The consultation request is registered, routed and callable from a fixed-seed
run.

## What the code does

- `src/farmbench/tools/registry/consultation.ts#consultationToolEntries`:
  - `manage_consultation` (order 92.6, lines 39-322), phase `M/A/E`, with an
    explicit input schema covering `action`/`verb`, `specialistId`,
    `specialist_id`, `topic`/`subject`, `brief`/`question`, ids and
    `requestKey`/`key` (43-137);
  - `consult_union_rep` (92.65, 324-...), phase `M/A/E`, which delegates to the
    same booking function with `union_rep`/`labour` (356-372);
  - `request_consultation` alias (92.61) sharing the canonical tool and forcing
    `action=request` (396-408).
- The alias map is `CONSULTATION_TOOL_ALIASES = { request_consultation: 'manage_consultation' }` (30-32).
- Registration: `consultationToolEntries` and the alias entries are spread in
  `src/farmbench/tools/registry.ts`.

## What works

- Three names, one handler, one ledger path - no duplicate settlement.
- Phase `M/A/E` matches a daytime booking; replies settle at Night.

## Notes

- Runtime: **not re-probed**.
