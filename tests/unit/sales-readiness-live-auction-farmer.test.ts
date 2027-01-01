/** Sales-readiness v2: live-animal auction reachability, reserve loss and quote parity. */
import { describe, expect, test } from 'bun:test';
import { createRun, endPhase } from '../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { visibleProfitOpportunities } from '../../src/farmbench/engine/profit-opportunities.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { exportToolSchemas } from '../../src/farmbench/tools/registry.ts';

function schemaFor(name: string): Record<string, unknown> {
  const entry = exportToolSchemas().find(
    (candidate) => candidate.name === name,
  );
  if (entry === undefined) throw new Error(`missing schema ${name}`);
  return entry.inputSchema as Record<string, unknown>;
}

describe('live animal auction sales readiness', () => {
  test('provider schema and observation expose the auction action', async () => {
    const manage = schemaFor('manage_livestock');
    const properties = (manage['properties'] ?? {}) as Record<
      string,
      Record<string, unknown>
    >;
    expect(properties['action']?.['enum']).toContain('auction');
    expect(properties['reserveBasis']).toBeDefined();
    const run = await createRun({ seed: '1' });
    expect(JSON.stringify(buildObservation(run.state))).toContain('auction');
    expect(
      visibleProfitOpportunities(run.state).some((row) => row.id === 'auction'),
    ).toBe(true);
  });

  test('a premium reserve is unsold, posts one failed-sale fee and stamps the herd', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const herd = session.run.state.livestock[0]!;
    const headBefore = herd.head;
    const cashBefore = session.run.state.finance.cashCents;
    const unsold = await invokeTool(session, 'manage_livestock', {
      action: 'auction',
      herdId: herd.id,
      headCount: 1,
      reserveBasis: 'premium',
    });
    expect(unsold.ok).toBe(true);
    expect(unsold.code).toBe('OK');
    const data = unsold.data as {
      sold: boolean;
      reason: string;
      failedSaleFeeCents: number;
      reserveBasis: string;
      reserveCentsPerHead: number;
    };
    expect(data.sold).toBe(false);
    expect(data.reason).toBe('RESERVE_NOT_MET');
    expect(data.reserveBasis).toBe('premium');
    expect(data.failedSaleFeeCents).toBeGreaterThan(0);
    expect(session.run.state.finance.cashCents).toBe(
      cashBefore - data.failedSaleFeeCents,
    );
    expect(session.run.state.livestock[0]!.head).toBe(headBefore);
    expect(session.run.state.livestock[0]!.lastAuctionOutcome).toMatchObject({
      sold: false,
      failedSaleFeeCents: data.failedSaleFeeCents,
    });
    expect(session.run.state.notices.at(-1)?.code).toBe('AUCTION_UNSOLD');
    const ledgerPosting =
      session.run.state.ledger.postings[
        session.run.state.ledger.postings.length - 1
      ];
    expect(
      ledgerPosting?.entries.some(
        (entry) =>
          entry.accountId === 'losses' &&
          entry.direction === 'debit' &&
          entry.amountCents === data.failedSaleFeeCents,
      ),
    ).toBe(true);
    // A retry on the same herd-day does not charge the failed-sale fee twice.
    const cashAfterFirst = session.run.state.finance.cashCents;
    const retry = await invokeTool(session, 'manage_livestock', {
      action: 'auction',
      herdId: herd.id,
      headCount: 1,
      reserveBasis: 'premium',
    });
    expect(
      (retry.data as { failedSaleFeeCents: number }).failedSaleFeeCents,
    ).toBe(0);
    expect(session.run.state.finance.cashCents).toBe(cashAfterFirst);
  });

  test('the auction quote reuses the live ladder and points at the auction action', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const quote = await invokeTool(session, 'get_auction_quote', {
      speciesId: 'layer',
      head: 1,
    });
    const quoteData = quote.data as {
      bids: { bidderId: string; priceCentsPerHead: number }[];
      referenceCentsPerHead: number;
      reserveCentsPerHead: number;
      enablingTool: string;
      enablingArgs: { action: string };
    };
    expect(quoteData.enablingTool).toBe('manage_livestock');
    expect(quoteData.enablingArgs.action).toBe('auction');
    const herd = session.run.state.livestock[0]!;
    const sale = await invokeTool(session, 'manage_livestock', {
      action: 'auction',
      herdId: herd.id,
      headCount: 1,
    });
    const saleData = sale.data as {
      winningBidCentsPerHead: number;
      reserveCentsPerHead: number;
    };
    expect(saleData.winningBidCentsPerHead).toBe(
      Math.max(...quoteData.bids.map((bid) => bid.priceCentsPerHead)),
    );
    expect(saleData.reserveCentsPerHead).toBe(quoteData.reserveCentsPerHead);
  });

  test('a settled auction writes buyer standing and a persisted sale notice', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const herd = session.run.state.livestock[0]!;
    const before =
      session.run.state.reputation?.counterparties?.['livestock_buyer'];
    const sold = await invokeTool(session, 'manage_livestock', {
      action: 'auction',
      herdId: herd.id,
      headCount: herd.head,
    });
    expect(sold.code).toBe('OK');
    const after =
      session.run.state.reputation?.counterparties?.['livestock_buyer'];
    expect(after?.score ?? 0).toBeGreaterThan(before?.score ?? 0);
    expect(session.run.state.notices.at(-1)?.code).toBe('AUCTION_SOLD');
    expect(session.run.state.livestock.length).toBe(0);
  });

  test('auction proceeds survive a phase tick in cash and the ledger', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const herd = session.run.state.livestock[0]!;
    const cashBefore = session.run.state.finance.cashCents;
    const sold = await invokeTool(session, 'manage_livestock', {
      action: 'auction',
      herdId: herd.id,
      headCount: 1,
    });
    const net = (sold.data as { netCents: number }).netCents;
    expect(session.run.state.finance.cashCents).toBe(cashBefore + net);
    const afterTick = endPhase(session.run);
    const cashPosting = afterTick.state.ledger.postings.find(
      (posting) => posting.memo === `Auction layer x1`,
    );
    expect(cashPosting).toBeDefined();
    expect(
      cashPosting?.entries.some(
        (entry) =>
          entry.accountId === 'cash' &&
          entry.direction === 'debit' &&
          entry.amountCents === net,
      ),
    ).toBe(true);
    expect(afterTick.state.finance.cashCents).toBeGreaterThanOrEqual(
      cashBefore + net,
    );
  });
});
