/**
 * Post-fix seed-1 probe for the stale-observation farmer audit.
 * Checks F1, F2, F3, F4, F5 and F6 against the fixed tree through the
 * public dispatcher where possible.
 * Run: bun prompt_results/agent-extra-readiness/observability/stale-observation-farmer/probes/probe-08-post-fix.seed1.ts
 */
import { readFileSync } from 'node:fs';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  imageryExpiry,
  imageryFresh,
} from '../../../../../src/farmbench/engine/imagery.ts';
import { infoDate } from '../../../../../src/farmbench/engine/info-state.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../../../src/farmbench/engine/ledger.ts';
import {
  createSession,
  invokeTool,
  sessionState,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();

const run = await createRun({ seed, catalog });
const session = createSession(run) as any;
const order: any = await invokeTool(session, 'order_imagery', {
  fieldId: 'F-001',
  productId: 'satellite_ndvi',
});
const firstOrderId = order.data?.orderId;
const firstOrder = sessionState(session).extendedSystems?.imagery?.orders?.[0];

const secondOrder: any = await invokeTool(session, 'order_imagery', {
  fieldId: 'F-001',
  productId: 'satellite_ndvi',
});
const orders = sessionState(session).extendedSystems?.imagery?.orders ?? [];

const staleSessionRun = await createRun({ seed, catalog });
const staleSession = createSession(staleSessionRun) as any;
await invokeTool(staleSession, 'order_imagery', {
  fieldId: 'F-001',
  productId: 'satellite_ndvi',
});
staleSession.run.state = {
  ...staleSession.run.state,
  clock: clockAtTick(15 * 4),
};
const staleOrderId =
  sessionState(staleSession).extendedSystems?.imagery?.orders?.[0]?.id ?? '';
const staleApply: any = await invokeTool(
  staleSession,
  'apply_imagery_prescription',
  { orderId: staleOrderId },
);

const unzonedSessionRun = await createRun({ seed, catalog });
const unzonedSession = createSession(unzonedSessionRun) as any;
await invokeTool(unzonedSession, 'order_imagery', {
  fieldId: 'F-001',
  productId: 'satellite_ndvi',
});
const unzonedOrderId =
  sessionState(unzonedSession).extendedSystems?.imagery?.orders?.[0]?.id ?? '';
unzonedSession.run.state = {
  ...sessionState(unzonedSession),
  fields: sessionState(unzonedSession).fields.map((field: any) => {
    if (field.id !== 'F-001') return field;
    const {
      zones: _zones,
      managementZones: _managementZones,
      ...bare
    } = field;
    return bare;
  }),
};
const unzonedApply: any = await invokeTool(
  unzonedSession,
  'apply_imagery_prescription',
  { orderId: unzonedOrderId },
);

const legacy = {
  id: 'IMG-LEGACY-WRAP',
  fieldId: 'F-001',
  productId: 'satellite_ndvi' as const,
  orderedYearIndex: 0,
  orderedDay: 360,
  validUntilDay: 10,
  values: { vigour: 0.5, moisture: 0.5, nitrogen: 0.5 },
  confidence: 0.9,
};

const brokeRun = await createRun({ seed, catalog });
const brokeSession = createSession(brokeRun) as any;
const brokeState = sessionState(brokeSession);
const ledger = postLedgerEntry(brokeState.ledger, brokeState.clock, 'probe draw', [
  {
    accountId: 'losses',
    direction: 'debit',
    amountCents: brokeState.finance.cashCents,
  },
  {
    accountId: 'cash',
    direction: 'credit',
    amountCents: brokeState.finance.cashCents,
  },
]);
brokeSession.run.state = {
  ...brokeState,
  ledger,
  finance: {
    ...brokeState.finance,
    cashCents: accountBalanceCents(ledger, 'cash'),
  },
};
const brokeOrder: any = await invokeTool(brokeSession, 'order_imagery', {
  fieldId: 'F-001',
  productId: 'satellite_ndvi',
});

const artifact = JSON.parse(
  readFileSync(
    'docs/reference/scripted-year-baseline.json',
    'utf8',
  ),
) as {
  readonly mechanicScenarios: readonly { readonly scenario: string }[];
};

console.log(
  JSON.stringify(
    {
      seed,
      F1: {
        code: staleApply.code,
        data: staleApply.data,
      },
      F2: {
        firstOrderId,
        secondOrderId: orders[1]?.id,
        firstValues: firstOrder?.values,
        secondValues: orders[1]?.values,
        different: JSON.stringify(orders[0]?.values) !== JSON.stringify(orders[1]?.values),
        secondCode: secondOrder.code,
      },
      F3: {
        code: unzonedApply.code,
        data: unzonedApply.data,
      },
      F4: {
        expiry: imageryExpiry(legacy),
        freshYear0Day361: imageryFresh(legacy, infoDate(0, 361)),
        freshYear1Day10: imageryFresh(legacy, infoDate(1, 10)),
        freshYear1Day11: imageryFresh(legacy, infoDate(1, 11)),
      },
      F5: {
        code: brokeOrder.code,
        data: brokeOrder.data,
      },
      F6: {
        imageryScenario:
          artifact.mechanicScenarios.find(
            (entry) => entry.scenario === 'imagery_freshness_lifecycle',
          ) ?? null,
      },
    },
    null,
    2,
  ),
);