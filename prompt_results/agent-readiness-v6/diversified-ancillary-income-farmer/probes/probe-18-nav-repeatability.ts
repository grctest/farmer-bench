/**
 * Fixed-seed dispatcher probe: stage-6/7 NAV and repeatability on seed 1.
 *
 * In-memory only; no live model provider. Exercises both NAV bases, the
 * decommission payable, second-year energy settlement, and invariant
 * durability across an end_phase tick.
 * Run from the repository root:
 *   bun prompt_results/agent-readiness-v6/diversified-ancillary-income-farmer/probes/probe-18-nav-repeatability.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

type Session = ReturnType<typeof createSession>;

async function openAt(day: number, phase: 'morning' | 'evening') {
  const run = await createRun({ seed: '1' });
  const phaseIndex = phase === 'morning' ? 0 : 2;
  return createSession({
    ...run,
    state: {
      ...run.state,
      clock: {
        ...run.state.clock,
        day,
        phase,
        ticks: (day - 1) * 4 + phaseIndex,
      },
    },
  });
}

const show = (label: string, value: unknown) =>
  console.log(label, JSON.stringify(value));
const call = (s: Session, name: string, args: Record<string, unknown> = {}) =>
  invokeTool(s, name, args);

// 1. Both NAV bases after a staged solar conversion.
{
  const s = await openAt(1, 'morning');
  const before = await call(s, 'get_nav_breakdown', {});
  const b = before.data as Record<string, unknown>;
  await call(s, 'convert_field_to_energy', {
    fieldId: 'F-001',
    technology: 'solar',
    acres: 10,
  });
  const after = await call(s, 'get_nav_breakdown', {});
  const a = after.data as Record<string, unknown>;
  const component = (payload: unknown, key: string) => {
    const components = (payload as Record<string, unknown>)['components'] as
      | Record<string, unknown>
      | undefined;
    return components?.[key];
  };
  show('NAV_BASES', {
    holdingBefore: b['totalCents'],
    forcedBefore: (b['forced'] as Record<string, unknown>)?.['totalCents'],
    holdingAfter: a['totalCents'],
    forcedAfter: (a['forced'] as Record<string, unknown>)?.['totalCents'],
    structuresBefore: component(b, 'structures'),
    structuresAfter: component(a, 'structures'),
    obligationsBefore: component(b, 'obligations'),
    obligationsAfter: component(a, 'obligations'),
    basisKeys: Object.keys(b).filter((k) =>
      /holding|forced|basis/.test(k),
    ),
  });
}

// 2. Second-year energy settlement (once-per-site-year).
{
  const s = await openAt(95, 'morning');
  await call(s, 'convert_field_to_energy', {
    fieldId: 'F-001',
    technology: 'solar',
    acres: 10,
  });
  s.run = {
    ...s.run,
    state: {
      ...s.run.state,
      clock: {
        ...s.run.state.clock,
        yearIndex: 0,
        day: 365,
        phase: 'evening',
        ticks: 1458,
      },
    },
  } as typeof s.run;
  const y0 = await call(s, 'settle_energy_contracts', {});
  s.run = {
    ...s.run,
    state: {
      ...s.run.state,
      clock: { ...s.run.state.clock, yearIndex: 1, day: 365, ticks: 2918 },
    },
  } as typeof s.run;
  const y1 = await call(s, 'settle_energy_contracts', {});
  const y1Data = y1.data as Record<string, unknown>;
  show('SECOND_YEAR_SETTLE', {
    year0Code: y0.code,
    year1Code: y1.code,
    year1RevenueCents: y1Data['revenueCents'],
    operatingFractions: y1Data['operatingFractions'],
  });
}

// 3. Invariant durability across an end_phase tick at the year boundary.
{
  const s = await openAt(365, 'evening');
  await call(s, 'convert_field_to_energy', {
    fieldId: 'F-001',
    technology: 'solar',
    acres: 10,
  });
  const tick = await call(s, 'end_phase', {});
  show('END_PHASE_TICK', {
    code: tick.code,
    clockAfter: {
      yearIndex: s.run.state.clock.yearIndex,
      day: s.run.state.clock.day,
      phase: s.run.state.clock.phase,
    },
    energySites: s.run.state.extendedSystems?.diversified?.energySites?.length,
    holdingNav: s.run.state.finance.cashCents,
  });
}
