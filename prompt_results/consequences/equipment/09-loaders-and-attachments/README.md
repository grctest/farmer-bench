# Consequence audit - loaders and attachments

Source-first audit of wrong attachment, misuse, overload, structural failure,
fuel/service neglect and unsafe skid-loader operation, including construct
defects in ditches, culverts, lanes, entrances and fences.

## Scope

- `skid_loader` - `construct`, self-propelled, 5 L/h, 70 L tank, 0-day lead,
  `ratedLoadT` 1.5, tasks grade/dig/lift/carry, 3,000,000c. Not opening.
- `skid_loader_bucket` - `ratedLoadT` 0.8, tasks dig/lift/carry, 150,000c.
- `skid_loader_blade` - `ratedLoadT` 1.2, task grade, 180,000c.
- `skid_loader_forks` - `ratedLoadT` 1.0, tasks lift/carry, 165,000c.
- Coupling: infrastructure assets (ditch, culvert, lane, field entrance, fence,
  gate), fields/crops, workers.

## Run identity

| Field | Value |
|---|---|
| Seed | `1`; repeats `2`, `3` specified, not executed |
| Ruleset | `standard` declared; resolves `realism_v1` |
| Opening scenario | canonical `standard` |
| Observability | `full` |
| Livestock detail | `herd` declared; `individual` resolved |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 for infrastructure persistence |

## Evidence classes

source-verified (all), committed-artifact (reference baseline), runtime-probed
(none), historical (none).

## Overall verdict

**Partially functional.**

- Technical support: strong. Attachment suitability, load rating, operator
  training/fatigue gate, condition gain per construct order, idempotency stamps,
  infrastructure condition/failure and storm/flood damage are persisted and
  coupled.
- Gaps: the catalog suitability field is not the authority, and the overload
  wear uplift is unreachable behind the hard overload refusal.

## Top findings

1. **Medium** - `catalog/equipment.ts` parses `suitableConstructTasks`, but the
   gate reads the hardcoded `application-constraints.ts#ATTACHMENT_CONSTRUCT_SUITABILITY`
   table. A catalog edit to suitability is silently ignored.
2. **Low** - `loaderOverloadWearUpliftPct` can never be positive on an allowed
   construct order: `constructAttachmentGate` refuses `actualLoadT > ratedLoadT`
   outright. The uplift is only observable through a caller-supplied rating.
3. **Low** - the loader and all three attachments are non-opening, so every
   construct chain needs 3,000,000c + an attachment before it starts.

## Coverage caveats

Runtime not re-probed. All four ids are acquisition-gated.
