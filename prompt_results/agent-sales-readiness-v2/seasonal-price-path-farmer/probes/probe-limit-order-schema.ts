/**
 * Fixed-seed probe: the generated provider schema marks place_limit_order's
 * only meaningful argument (priceCents) as readOnly, and a call that follows
 * that schema parks a zero-price order that silently expires at the Night close.
 *
 * Run: bun prompt_results/agent-sales-readiness-v2/seasonal-price-path-farmer/probes/probe-limit-order-schema.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { settleLimitOrdersNight } from '../../../../src/farmbench/engine/market-system.ts';
import { exportToolSchemas } from '../../../../src/farmbench/tools/registry.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const schema = exportToolSchemas().find(
  (entry) => entry.name === 'place_limit_order',
)?.inputSchema;
const priceSchema =
  typeof schema?.['properties'] === 'object' && schema['properties'] !== null
    ? (schema['properties'] as Record<string, unknown>)['priceCents']
    : undefined;

const run = await createRun({ seed: '1' });
const session = createSession(run);
const placed = await invokeTool(session, 'place_limit_order', {});
const settled = settleLimitOrdersNight(session.run.state, session.run.state.clock);

console.log(
  JSON.stringify(
    {
      seed: '1',
      publishedPriceCentsSchema: priceSchema ?? null,
      schemaFollowingCall: {
        code: placed.code,
        parkedId: placed.data?.id ?? null,
        amountCents: placed.data?.amountCents ?? null,
        fillsAt: placed.data?.fillsAt ?? null,
      },
      afterNight: {
        scheduledIds: settled.scheduled.map((item) => item.id),
        notices: settled.notices.map((notice) => notice.code),
      },
    },
    null,
    2,
  ),
);
