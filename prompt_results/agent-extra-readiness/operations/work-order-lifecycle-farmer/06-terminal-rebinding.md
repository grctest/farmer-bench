# 6. Terminal rebinding

**Verdict: PARTIAL (source-verified).**

## Contract / docs

`lat.md/scheduler.md#Work orders` — terminal orders cannot be rebound to a new field or operation.

## Evidence

- **source-verified** — `src/farmbench/tools/registry-work-order-activation.ts:1043-1149` wraps reserve/activate in try/catch and returns `VALIDATION_ERROR` with the error message, so activation rebinding is a clean domain error.
- **source-verified** — `src/farmbench/tools/registry/scheduler.ts:418-483` (pause/cancel) have no such wrapper (stage 5), producing the same terminal order with a different error class.

## What works

Activation-time rebinding is already surfaced as a domain error rather than a harness fault.

## What is broken / missing

Terminal handling is inconsistent across tools (WO-02, Medium): the same terminal order yields `VALIDATION_ERROR` via activation but `HARNESS_ERROR` via pause/cancel.

## Fix

Centralise terminal-status rejection in one helper used by every work-order mutation tool, returning a single registered domain code.
