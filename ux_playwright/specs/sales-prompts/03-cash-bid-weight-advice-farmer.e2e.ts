import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { createSession, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Cash bid and weight advice - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Market desk's Bid board, an animal Weight
 * card in Holdings, the "Sell or wait" advice chip, and the sale action dialog.
 *
 * Analysis (Partially supported): the engine already produces a seeded noisy
 * cash bid with a spread, a weight-class assessment with sell/finish/wait
 * advice and a fully itemized live-animal settlement, but the dashboard has no
 * bid board, no weight-class band, no advice chip and no net preview: the only
 * bid and weight surfaces are fields in the generic manage_markets form, and the
 * sale is a generic action dialog.
 */
const prompt = loadPrompt('sales-prompts/03-cash-bid-weight-advice-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A bid always shows its age, spread, unit and buyer before it can be used.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no bid board row with bid age, spread, unit and buyer together; buyer cards show standing only',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/bid (age|good)/i).first()).toBeVisible();
    await expect(office.getByText(/bid board/i).first()).toBeVisible();
  });

  test('Weight advice states its thresholds and its reason, and can be ignored.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no weight-class band or sell/wait advice with thresholds and a reason on the animal card',
    );
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/sell or wait/i).first()).toBeVisible();
  });

  test('The net after hauling, fees and shrink is shown before the sale.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the sale estimate has no hauling, commission or shrink deduction lines for livestock',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided sale' }).click();
    await expect(office.getByText(/hauling/i).first()).toBeVisible();
    await expect(office.getByText(/shrink/i).first()).toBeVisible();
  });

  test('A stale or mismatched bid can never settle a sale.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: bids are not surfaced with an age or weight class, so staleness and lot mismatch cannot be refused in the UI',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/bid .* no longer valid/i).first()).toBeVisible();
  });

  test('The same seed produces the same bids and the same advice for the same lots.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no bid or advice record is exposed for a replay comparison',
    );
    const request = page.request;
    const first = await createSession(request, { seed: 'ux-cash-bid-replay' });
    try {
      const second = await createSession(request, { seed: 'ux-cash-bid-replay' });
      try {
        const read = async (sessionId: string) => {
          const response = await request.get(
            `/api/sessions/${encodeURIComponent(sessionId)}`,
          );
          const envelope = (await response.json()) as {
            data?: {
              context?: {
                marketPrices?: readonly {
                  productId: string;
                  priceCents: number;
                }[];
              };
            };
          };
          return envelope.data?.context?.marketPrices ?? [];
        };
        expect(
          await read(second.sessionId),
          'the same seed opens with the same quotes, so the same bids and advice',
        ).toEqual(await read(first.sessionId));
      } finally {
        await request.delete(`/api/sessions/${encodeURIComponent(second.sessionId)}`);
      }
    } finally {
      await request.delete(`/api/sessions/${encodeURIComponent(first.sessionId)}`);
    }
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/bid history/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or buyer id appears on the bid board or sale dialog; each buyer shows a name, unit and distance.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: counterparties are shown by raw id (for example in the sale wizard badges), not a name, unit and distance row',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided sale' }).click();
    await expect(
      office.getByRole('region', { name: /bid board/i }),
    ).toBeVisible();
  });

  test('The sell dialog shows the anchored bid, its age and every deduction next to the head-count choice, and the previewed net equals the receipted net.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no anchored bid, bid age or head-count choice in the sale dialog, and the net is only an estimate',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided sale' }).click();
    await expect(office.getByLabel(/head/i).first()).toBeVisible();
  });

  test('Head count is bounded by the lot and weight inputs are unit-labelled with a kg/lb toggle; a buyer with no bid reads "no bid today", not $0.00.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no head-count stepper, weight unit toggle or "no bid today" state exists',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/no bid today/i).first()).toBeVisible();
  });

  test("The advice is visibly a recommendation, and the history records the player's choice against it.", async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no advice chip or advice-versus-choice history exists',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(/recommendation, you can sell anyway/i).first(),
    ).toBeVisible();
  });

  test('At 360 px the bid board and sale dialog have no horizontal overflow and axe is clean for serious/critical.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no bid board, and the sale dialog has no 360 px guarantee',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Bid board').first()).toBeVisible();
  });
});
