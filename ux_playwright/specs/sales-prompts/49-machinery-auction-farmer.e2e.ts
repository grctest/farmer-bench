import type { APIRequestContext, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Machinery auction - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an "Equipment auction" card on the Market
 * board when a sale is scheduled; a consign action on a machine; the hammer
 * reveal; inbox settlement.
 *
 * Analysis (Partially supported): the machinery auction exists end to end in
 * the engine (`list_machine_auction`, `settle_machine_auction`,
 * `relist_machine_auction`) and the Auctions slice already publishes a hammer
 * estimate beside the reserve, but the player-facing flow is a generic tool
 * form plus a generic readout: no estimate range or factor rows, no reserve
 * guidance or fee preview, settle and relist with no auction surface, a passed
 * lot that disappears, and a receipt that truncates before proceeds and gain.
 *
 * Results (prompt_results/agent-sales-readiness-v2/49-machinery-auction-farmer):
 * PASS WITH FINDINGS; findings 0 high, 1 medium, 2 low - the pre-listing hammer
 * estimate uses a different seed and book basis than settlement (FB-49-01), the
 * auction hammer omits the used-sale haircut applied by the direct sale
 * (FB-49-02) and no bidding action is exposed; the hammer is engine-drawn
 * (FB-49-03).
 */
const prompt = loadPrompt('sales-prompts/49-machinery-auction-farmer.md');

interface AuctionDetails {
  readonly sold?: boolean;
  readonly machineId?: string;
  readonly bookCents?: number;
  readonly grossCents?: number;
  readonly noisePct?: number;
  readonly reserveMet?: boolean;
  readonly reserveBasis?: string;
  readonly commissionCents?: number;
  readonly transportCents?: number;
  readonly proceedsCents?: number;
  readonly gainCents?: number;
  readonly lossCents?: number;
  readonly relistFeeCents?: number;
  readonly relistCostCents?: number;
  readonly reason?: string;
  readonly field?: string;
}

interface AuctionListing {
  readonly listingId: string;
  readonly machineId: string;
  readonly status: string;
  readonly reserveCents: number;
  readonly bookCents: number;
  readonly grossEstimateCents: number;
  readonly reserveMet: boolean;
}

interface AuctionCall {
  readonly ok: boolean;
  readonly code: string;
  readonly details: AuctionDetails;
}

/** The shed's machine ids, from the live turn context. */
async function shedMachines(
  request: APIRequestContext,
  sessionId: string,
): Promise<readonly string[]> {
  const detail = await sessionDetail(request, sessionId);
  const machines =
    (
      detail.context as unknown as {
        machines?: readonly { machineId: string }[];
      }
    )?.machines ?? [];
  return machines.map((machine) => machine.machineId);
}

/** The engine-published Auctions slice on the Market desk. */
async function auctionListings(
  request: APIRequestContext,
  sessionId: string,
): Promise<readonly AuctionListing[]> {
  const detail = await sessionDetail(request, sessionId);
  const context = detail.context as unknown as {
    desks?: {
      sales?: { auctions?: { machines?: readonly AuctionListing[] } };
    };
  };
  return context.desks?.sales?.auctions?.machines ?? [];
}

async function cashCents(
  request: APIRequestContext,
  sessionId: string,
): Promise<number> {
  const detail = await sessionDetail(request, sessionId);
  return detail.context?.finance?.cashCents ?? 0;
}

async function callAuction(
  request: APIRequestContext,
  sessionId: string,
  name: string,
  args: Record<string, unknown>,
): Promise<AuctionCall> {
  const result = await submitTurn(request, sessionId, [{ name, args }]);
  return {
    ok: result.ok,
    code: result.code,
    details: (result.results[0]?.details ?? {}) as AuctionDetails,
  };
}

async function listMachine(
  request: APIRequestContext,
  sessionId: string,
  machineId: string,
  reserveCents?: number,
): Promise<AuctionCall> {
  return callAuction(request, sessionId, 'list_machine_auction', {
    machineId,
    ...(reserveCents === undefined ? {} : { reservePriceCents: reserveCents }),
  });
}

async function settleAuction(
  request: APIRequestContext,
  sessionId: string,
  listingId: string,
): Promise<AuctionCall> {
  return callAuction(request, sessionId, 'settle_machine_auction', {
    listingId,
  });
}

async function relistAuction(
  request: APIRequestContext,
  sessionId: string,
  listingId: string,
): Promise<AuctionCall> {
  return callAuction(request, sessionId, 'relist_machine_auction', {
    listingId,
  });
}

/** List and settle the first machine in a seeded session; returns the hammer. */
async function hammerOnce(
  request: APIRequestContext,
  seed: string,
): Promise<number> {
  const { sessionId } = await createSession(request, { seed });
  try {
    const machineId = (await shedMachines(request, sessionId))[0] ?? '';
    await listMachine(request, sessionId, machineId, 0);
    const listingId =
      (await auctionListings(request, sessionId)).find(
        (lot) => lot.machineId === machineId,
      )?.listingId ?? '';
    const settled = await settleAuction(request, sessionId, listingId);
    expect(settled.details.sold, 'the seeded auction sells').toBe(true);
    return settled.details.grossCents ?? -1;
  } finally {
    await stopSession(request, sessionId);
  }
}

/** The Market desk in the Farm office. */
async function marketDesk(page: Page) {
  await openOffice(page, 'Market');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can consign a machine, set a reserve and read the outcome without JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'auction-machine');
    // The consign form is real, with a machine picker and a reserve field.
    await expect(action.getByLabel('Machine')).toBeVisible();
    await expect(action.getByLabel(/reserve/i)).toBeVisible();
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    // But there is no hammer reveal or outcome surface in the dialog.
    await expect(action.getByText(/hammer/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the consign form has a reserve field but no hammer reveal or outcome readout - the auction result only appears as a generic receipt line',
    );
    await expect(action.getByText(/hammer/i)).toBeVisible();
    await plainLanguage(page);
  });

  test('The hammer estimate explains its factors and shows uncertainty.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    // The Auctions slice prints one gross estimate beside reserve and book.
    await expect(office.getByRole('heading', { name: 'Auctions' })).toBeVisible();
    await expect(office.getByText(/grossEstimateCents/)).toBeVisible();
    await expect(office.getByText(/reserveCents/)).toBeVisible();
    test.fail(
      true,
      'gap: the hammer factors (condition, hours/4000 h, 4%/year age, ±10% market noise) are engine-only and the board prints one number with no band and no "why"',
    );
    await expect(office.getByText(/estimated hammer/i)).toBeVisible();
    await expect(office.getByText(/market noise/i)).toBeVisible();
  });

  test('The hammer estimate explains its factors and shows uncertainty. - estimate matches the settlement hammer', async ({
    page,
  }) => {
    await startFarm(page);
    const request = page.request;
    const { sessionId } = await createSession(request, { seed: '1' });
    try {
      const machineId = (await shedMachines(request, sessionId))[0] ?? '';
      await listMachine(request, sessionId, machineId, 0);
      const listing = (await auctionListings(request, sessionId)).find(
        (lot) => lot.machineId === machineId,
      );
      expect(listing, 'the board publishes the lot').toBeDefined();
      const estimate = listing?.grossEstimateCents ?? 0;
      expect(estimate, 'the board publishes an estimate').toBeGreaterThan(0);
      const settled = await settleAuction(
        request,
        sessionId,
        listing?.listingId ?? '',
      );
      expect(settled.details.grossCents ?? 0).toBeGreaterThan(0);
      test.fail(
        true,
        'gap: FB-49-01 (Medium) - the pre-listing estimate uses machineBookValueCents and energyWeatherSeedForState while settlement uses fullConditionValueCents and the run seed, so the published estimate cannot be reproduced at settlement',
      );
      expect(estimate, 'the published estimate equals the settled hammer').toBe(
        settled.details.grossCents,
      );
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('A reserve-met lot settles to cash and removes the machine from the shed.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'auction-machine');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    // A receipt comes back, but it is the generic outcome and keeps four
    // cents lines - the hammer, commission and removal are not stated.
    await expect(action.getByText(/That is done/)).toBeVisible();
    // Engine authority (results stages 3-4): a reserve-met lot settles the
    // hammer to cash, nets 3% commission plus transport, removes the machine
    // and cannot settle twice.
    const request = page.request;
    const { sessionId } = await createSession(request, { seed: '1' });
    try {
      const machineId = (await shedMachines(request, sessionId))[0] ?? '';
      const listed = await listMachine(request, sessionId, machineId, 0);
      expect(listed.code, 'listing a shed machine succeeds').toBe('OK');
      const listing = (await auctionListings(request, sessionId)).find(
        (lot) => lot.machineId === machineId,
      );
      expect(listing, 'the open lot is published on the Auctions slice').toBeDefined();
      const cashBefore = await cashCents(request, sessionId);
      const settled = await settleAuction(
        request,
        sessionId,
        listing?.listingId ?? '',
      );
      expect(settled.code, 'settling an open lot succeeds').toBe('OK');
      expect(settled.details.sold, 'the reserve-met lot sells').toBe(true);
      expect(settled.details.reserveMet).toBe(true);
      expect(
        settled.details.reserveBasis,
        'the reserve is compared to the gross hammer',
      ).toBe('gross');
      expect(settled.details.transportCents, 'flat transport').toBe(15_000);
      expect(
        settled.details.commissionCents,
        '3% commission on the hammer',
      ).toBe(Math.round((settled.details.grossCents ?? 0) * 0.03));
      expect(
        settled.details.proceedsCents,
        'net = hammer - commission - transport',
      ).toBe(
        (settled.details.grossCents ?? 0) -
          (settled.details.commissionCents ?? 0) -
          (settled.details.transportCents ?? 0),
      );
      expect(
        (await cashCents(request, sessionId)) - cashBefore,
        'cash rises by exactly the net proceeds',
      ).toBe(settled.details.proceedsCents);
      expect(
        await shedMachines(request, sessionId),
        'the machine leaves the shed',
      ).not.toContain(machineId);
      const again = await settleAuction(
        request,
        sessionId,
        listing?.listingId ?? '',
      );
      expect(again.code, 'the same lot cannot settle twice').toBe(
        'AUCTION_CLOSED',
      );
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: the auction receipt is the generic "That is done" line - no hammer, no settlement ticket and no statement that the machine left the shed',
    );
    await expect(action.getByText(/sold/i)).toBeVisible();
    await expect(action.getByText(/removed from the shed/i)).toBeVisible();
  });

  test('A passed lot charges the relist fee only when the player relists, and keeps the machine.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    // The board filters to open lots only - a passed lot is invisible.
    await expect(office.getByRole('heading', { name: 'Auctions' })).toBeVisible();
    await expect(office.getByText(/passed/i)).toHaveCount(0);
    // Engine authority (results stage 5): a passed lot moves no cash and
    // keeps the machine; the 7,500c relist fee posts once, on Relist.
    const request = page.request;
    const { sessionId } = await createSession(request, { seed: '1' });
    try {
      const machineId = (await shedMachines(request, sessionId))[0] ?? '';
      const listed = await listMachine(
        request,
        sessionId,
        machineId,
        Number.MAX_SAFE_INTEGER,
      );
      expect(listed.code, 'listing with a reserve succeeds').toBe('OK');
      const listingId =
        (await auctionListings(request, sessionId)).find(
          (lot) => lot.machineId === machineId,
        )?.listingId ?? '';
      const cashBefore = await cashCents(request, sessionId);
      const passed = await settleAuction(request, sessionId, listingId);
      expect(passed.details.sold, 'an impossible reserve does not sell').toBe(
        false,
      );
      expect(passed.details.reserveMet).toBe(false);
      expect(passed.details.reason, 'the lot states why it passed').toBe(
        'reserve_not_met',
      );
      expect(
        await cashCents(request, sessionId),
        'a passed lot moves no cash',
      ).toBe(cashBefore);
      expect(
        await shedMachines(request, sessionId),
        'a passed lot keeps the machine',
      ).toContain(machineId);
      const relisted = await relistAuction(request, sessionId, listingId);
      expect(relisted.code, 'a not_sold lot can be relisted').toBe('OK');
      const fee = relisted.details.relistFeeCents ?? 0;
      expect(fee, 'the published relist fee').toBe(7_500);
      expect(
        await cashCents(request, sessionId),
        'the relist fee is charged on Relist',
      ).toBe(cashBefore - fee);
      const secondPass = await settleAuction(request, sessionId, listingId);
      expect(secondPass.details.sold).toBe(false);
      const secondRelist = await relistAuction(request, sessionId, listingId);
      expect(secondRelist.code, 'the relisted lot can pass again').toBe('OK');
      expect(
        secondRelist.details.relistFeeCents,
        'the fee is charged at most once per listing',
      ).toBe(0);
      expect(
        await cashCents(request, sessionId),
        'a second relist charges nothing',
      ).toBe(cashBefore - fee);
      expect(
        secondRelist.details.relistCostCents,
        'the listing records the one fee paid',
      ).toBe(fee);
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: the board filters status === "open", so a not_sold listing vanishes from the board, with no passed-lot card, no relist fee shown, and no Relist or Withdraw action',
    );
    await expect(office.getByText(/passed/i)).toBeVisible();
    await expect(office.getByText(/relist/i)).toBeVisible();
  });

  test('The same seed and the same choices produce the same hammer on retry.', async ({
    page,
  }) => {
    await startFarm(page, { seed: 'ux-auction-seed' });
    const action = await openAction(page, 'auction-machine');
    // Nothing in the form explains that the hammer is seeded and repeatable.
    await expect(action.getByLabel('Machine')).toBeVisible();
    await expect(action.getByText(/same seed/i)).toHaveCount(0);
    // Engine authority (results stage 7): the hammer is a pure function of
    // seed, day and machine id, so a retry with the same seed repeats it.
    const first = await hammerOnce(page.request, 'ux-auction-seed');
    const second = await hammerOnce(page.request, 'ux-auction-seed');
    expect(first, 'the same seed settles a hammer').toBeGreaterThan(0);
    expect(first, 'the same seed and choices settle the same hammer').toBe(
      second,
    );
    test.fail(
      true,
      'gap: the seeded hammer is engine truth and no UI copy says a retry with the same seed and choices repeats the result',
    );
    await expect(action.getByText(/same seed/i)).toBeVisible();
  });

  test('The settlement ticket reconciles to the hammer minus commission.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(office.getByRole('heading', { name: 'Auctions' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no settlement ticket with hammer, commission and net lines - commission and transport are engine values cut by the four-line receipt cap',
    );
    await expect(office.getByText(/commission/i)).toBeVisible();
    await expect(office.getByText(/net/i)).toBeVisible();
  });

  test('A bound machine is blocked or warned before consignment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /^Select machine / })
      .first()
      .click();
    // The Equipment desk's Auction check already explains dependencies.
    const auction = office.getByRole('region', { name: 'Auction check' });
    await expect(auction).toBeVisible();
    await expect(
      auction.getByText(/Dependent orders|Nothing open depends on this machine/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the warning lives only on the Equipment desk auction check - the consign form itself does not warn, and the machine options carry no bound status',
    );
    const action = await openAction(page, 'auction-machine');
    await expect(action.getByText(/in use on a work order/i)).toBeVisible();
  });

  test('No raw machine id, tool name or JSON appears on the auction board, consignment dialog or settlement ticket; the machine is named and chosen from a list.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    // The board readout prints machineId, and listings are not titled by name.
    await expect(office.getByRole('heading', { name: 'Auctions' })).toBeVisible();
    test.fail(
      true,
      'gap: the Auctions slice prints machineId and the machine picker appends the raw id; options carry no hours or condition, and the board has no machine name',
    );
    await noEngineIds(page);
    await plainLanguage(page);
  });

  test('The reserve is bounded, unit-labelled in dollars and defaulted to the estimate midpoint, with the guidance band visible while it is set.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'auction-machine');
    // A reserve field exists, but as raw cents with only a minimum of zero.
    const reserve = action.getByLabel(/reserve/i);
    await expect(reserve).toBeVisible();
    await expect(reserve).toHaveValue('');
    test.fail(
      true,
      'gap: reservePriceCents is a raw cents field with min 0 - no dollar unit, no maximum, no midpoint default and no guidance band',
    );
    await expect(action.getByText(/midpoint/i)).toBeVisible();
    await expect(action.getByText(/guidance/i)).toBeVisible();
  });

  test('The reserve is bounded, unit-labelled in dollars and defaulted to the estimate midpoint, with the guidance band visible while it is set. - engine validation', async ({
    page,
  }) => {
    await startFarm(page);
    // Engine authority (results stage 6): the reserve must be a non-negative
    // safe integer in cents, and a refused reserve lists nothing.
    const request = page.request;
    const { sessionId } = await createSession(request, { seed: '1' });
    try {
      const machineId = (await shedMachines(request, sessionId))[0] ?? '';
      const negative = await listMachine(request, sessionId, machineId, -1);
      expect(negative.code, 'a negative reserve is refused').toBe(
        'VALIDATION_ERROR',
      );
      expect(negative.details.field).toBe('reservePriceCents');
      const fractional = await listMachine(request, sessionId, machineId, 1.5);
      expect(fractional.code, 'a non-integer reserve is refused').toBe(
        'VALIDATION_ERROR',
      );
      expect(
        await auctionListings(request, sessionId),
        'a refused reserve lists nothing',
      ).toHaveLength(0);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('The listing and relist fees are in the deal block before Consign, and the button names the fee it will charge.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'auction-machine');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    // The primary button is the generic Do it, with no fee in its name.
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(
      action.getByRole('button', { name: /^(Do it|Run check)$/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no listing or relist fee is shown before Consign - the listing posts no fee, the 7,500c relist fee is only echoed after a call, and the button is the generic Do it',
    );
    await expect(action.getByText(/listing fee/i)).toBeVisible();
    await expect(action.getByText(/relist fee/i)).toBeVisible();
  });

  test('The settlement is a receipt in the dialog - hammer, commission and net reconcile - with "Consign another".', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'auction-machine');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    await expect(action.getByText(/Receipt/)).toBeVisible();
    test.fail(
      true,
      'gap: the receipt keeps four cents lines and offers a generic "Do another", not "Consign another" - the hammer, commission and net are not reconciled',
    );
    await expect(
      action.getByRole('button', { name: /consign another/i }),
    ).toBeVisible();
  });

  test('The consignment dialog is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'auction-machine');
    // The generic form is keyboard-reachable.
    await action.getByLabel('Machine').focus();
    await expect(action.getByLabel('Machine')).toBeFocused();
    test.fail(
      true,
      'gap: there is no consignment dialog with a reserve control, guidance band or fee block to keyboard through - the generic auction form is the only surface',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await page.keyboard.press('Escape');
    await expect(action).toBeHidden();
  });
});
