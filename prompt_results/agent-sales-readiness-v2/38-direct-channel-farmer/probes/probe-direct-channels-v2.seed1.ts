/**
 * Fixed-seed (seed 1) re-probe after the direct-channel implementation fixes.
 * Prints the live dispatcher outcome for each previously broken/unreachable
 * behaviour. Nothing is asserted; the JSONL output is the evidence.
 *
 * Run: bun prompt_results/agent-sales-readiness-v2/38-direct-channel-farmer/probes/probe-direct-channels-v2.seed1.ts
 */

import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

type Session = ReturnType<typeof createSession>;

function addLot(
  session: Session,
  id: string,
  productId: string,
  quantity: number,
  valuePerUnit: number,
  unit = 'bu',
) {
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      inventory: [
        ...session.run.state.inventory,
        {
          id,
          productId,
          quantity,
          unit,
          grade: 'US No. 1',
          valueCents: Math.round(quantity * valuePerUnit),
        },
      ],
    },
  };
}

function setDay(session: Session, day: number, phaseTickOffset = 0) {
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      clock: clockAtTick((day - 1) * 4 + phaseTickOffset),
    },
  };
}

const push = (label: string, data: Record<string, unknown>) => {
  console.log(JSON.stringify({ label, ...data }));
};

async function armMain() {
  const run = await createRun({
    seed: '1',
    competitors: false,
    spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
  });
  const session = createSession(run);
  addLot(session, 'L-P1', 'corn', 3000, 460);

  const obs = await invokeTool(session, 'get_observation', {});
  const obsData = obs.data as any;
  const direct = (obsData.sales?.directChannels ?? []).find(
    (row: any) => row.channelId === 'direct_csa',
  );
  push('observation_direct_channels', {
    code: obs.code,
    salesKeys: Object.keys(obsData.sales ?? {}),
    directCsaChannel: direct,
    catalogueFields: Object.keys(obsData.catalogues?.channels?.[0] ?? {}),
    catalogueDirectCsa: (obsData.catalogues?.channels ?? []).find(
      (row: any) => row.id === 'direct_csa',
    ),
    catalogueDirectLocal: (obsData.catalogues?.channels ?? []).find(
      (row: any) => row.id === 'direct_local',
    ),
  });

  const before = await invokeTool(session, 'get_market_channels', {
    cropId: 'corn',
  });
  const rowBefore = (before.data as any).channels.find(
    (r: any) => r.id === 'direct_csa',
  );

  const sale = await invokeTool(session, 'sell_direct', {
    channel: 'direct_csa',
    crop: 'corn',
    quantity: 100,
  });
  const saleData = sale.data as any;
  push('sale_on_time_credit', {
    code: sale.code,
    standing: saleData.standing,
    nextStanding: saleData.nextStanding,
    deliveryStanding: saleData.deliveryStanding,
    priceCentsPerUnit: saleData.priceCentsPerUnit,
    counterKey: saleData.counterKey,
  });

  const after = await invokeTool(session, 'get_market_channels', {
    cropId: 'corn',
  });
  const rowAfter = (after.data as any).channels.find(
    (r: any) => r.id === 'direct_csa',
  );
  push('crop_filtered_read_after_sale', {
    beforeSoldToday: rowBefore.soldToday,
    soldToday: rowAfter.soldToday,
    remainingCapacity: rowAfter.remainingCapacity,
    buyerStanding: rowAfter.buyerStanding,
    counterKey: rowAfter.counterKey,
  });

  const second = await invokeTool(session, 'sell_direct', {
    channel: 'direct_csa',
    crop: 'corn',
    quantity: 100,
  });
  const secondData = second.data as any;
  push('next_sale_uses_blended_standing', {
    code: second.code,
    standing: secondData.standing,
    priceCentsPerUnit: secondData.priceCentsPerUnit,
    basePriceCentsPerUnit: secondData.basePriceCentsPerUnit,
  });

  const caller = await invokeTool(session, 'sell_direct', {
    channel: 'direct_csa',
    crop: 'corn',
    quantity: 10,
    priceCentsPerUnit: 999999,
    premiumPct: 75,
    premiumPercent: 75,
  });
  push('caller_premium_ignored', {
    code: caller.code,
    priceCentsPerUnit: (caller.data as any).priceCentsPerUnit,
    ignoredArgs: (caller.data as any).ignoredArgs,
  });

  const fill = await invokeTool(session, 'sell_direct', {
    channel: 'direct_csa',
    crop: 'corn',
    quantity: 390,
  });
  const over = await invokeTool(session, 'sell_direct', {
    channel: 'direct_csa',
    crop: 'corn',
    quantity: 1,
  });
  push('capacity_exceeded_enabling_tool', {
    fillCode: fill.code,
    fillRemaining: (fill.data as any).remainingCapacity,
    overCode: over.code,
    enablingTool: (over.data as any).enablingTool,
  });

  const contract = await invokeTool(session, 'sell_direct', {
    channel: 'cover_mix_service',
    crop: 'cover_mix',
    quantity: 1,
  });
  push('contract_channel_refused', {
    code: contract.code,
    reason: (contract.data as any).reason,
  });
}

async function armCert() {
  const run = await createRun({
    seed: '1',
    competitors: false,
    spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
  });
  const session = createSession(run);
  addLot(session, 'L-C1', 'corn', 500, 460);
  setDay(session, 90);

  const blocked = await invokeTool(session, 'sell_direct', {
    channel: 'food_hub',
    crop: 'corn',
    quantity: 10,
  });
  push('certification_required_enabling_tool', {
    code: blocked.code,
    data: blocked.data,
  });

  const apply = await invokeTool(session, 'apply_certification', {
    certification: 'local_csa',
    acres: 30,
  });
  push('apply_local_csa', {
    code: apply.code,
    data:
      apply.code === 'OK'
        ? {
            certificationId: (apply.data as any).certificationId,
            feeCents: (apply.data as any).feeCents,
          }
        : apply.data,
  });

  const chans = await invokeTool(session, 'get_market_channels', {
    cropId: 'corn',
  });
  const hub = (chans.data as any).channels.find(
    (r: any) => r.id === 'food_hub',
  );
  push('food_hub_gate_while_records_incomplete', {
    gateSatisfied: hub.gateSatisfied,
    recordsComplete: hub.recordsComplete,
    expectedRecords: hub.expectedRecords,
    premiumPayable: hub.premiumPayable,
    requires_certification: hub.requires_certification,
  });

  const sale = await invokeTool(session, 'sell_direct', {
    channel: 'food_hub',
    crop: 'corn',
    quantity: 10,
  });
  push('food_hub_sale_after_cert', {
    code: sale.code,
    certificationPremiumPct: (sale.data as any).certificationPremiumPct,
    premiumWithheldReason: (sale.data as any).premiumWithheldReason,
  });
}

async function armLivestock() {
  const run = await createRun({
    seed: '1',
    competitors: false,
    spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
  });
  const session = createSession(run);
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      inventory: [
        ...session.run.state.inventory,
        {
          id: 'L-EGGS',
          productId: 'eggs',
          quantity: 24,
          unit: 'egg',
          valueCents: 480,
          origin: { herdId: 'H-001', day: 1, yearIndex: 0 },
        },
      ],
    },
  };
  const eggs = await invokeTool(session, 'sell_direct', {
    channel: 'direct_csa',
    crop: 'eggs',
    quantity: 12,
  });
  push('livestock_direct_eggs', {
    code: eggs.code,
    revenueCents: (eggs.data as any).revenueCents,
    standing: (eggs.data as any).standing,
    channelPremiumPct: (eggs.data as any).channelPremiumPct,
    effectivePremiumPct: (eggs.data as any).effectivePremiumPct,
    nextStanding: (eggs.data as any).nextStanding,
  });

  const beef = await invokeTool(session, 'sell_direct', {
    channel: 'direct_csa',
    crop: 'beef-calf',
    quantity: 1,
  });
  push('livestock_unlisted_product_refused', {
    code: beef.code,
    reason: (beef.data as any).reason,
  });
}

await armMain();
await armCert();
await armLivestock();
