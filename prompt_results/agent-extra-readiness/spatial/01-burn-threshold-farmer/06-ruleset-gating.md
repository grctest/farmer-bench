# Ruleset gating

**Audit lens:** 01 burn threshold farmer  
**Stage verdict:** Works (enforcement), doc gap  
**Evidence:** source-verified

## What the design promises

Prompt 3.6 asks that zone/cell overloads be unreachable under `standard` and that this be stated in standard-facing docs.

## What I checked against current source

- `gridTickEnabled:287-292` returns false for `standard` and otherwise requires grid ref + zones (source-verified).
- Standard runs stay bit-identical; realism is opt-in (`README.md#Rulesets`) (source-verified).
- Standard-facing tool docs omit the caveat (source-verified).

## Verdict

Works (enforcement), doc gap.

## Related findings

F5
