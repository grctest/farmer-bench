import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { createSession, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  keyboardShortcuts,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Seasonal price path - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Price board card on the HUD, the Market
 * desk, a "Today at the farm" suggestion when a lot sits in a strong seasonal
 * window, the tabbed journal (Turns, Inbox, Alerts, Deadlines) and the sell
 * action dialog.
 *
 * Analysis (Partially supported): the engine already runs a seeded seasonal
 * path (a 4% pre-harvest pulse and a 10% harvest discount around per-crop peak
 * days) and the Market desk derives a same-day seasonal average and p10-p90
 * band from earlier closes plus a futures carry advisory, but these sit inside
 * details rows, there is no seasonal chart or guide, no price alert, no
 * storage-cost projector and no seasonal context in the sale wizard.
 */
const prompt = loadPrompt('sales-prompts/01-seasonal-price-path-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("The seasonal position of today's price is visible before any sale.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Commodity prices')).toBeVisible();
    await expect(
      office
        .getByText(/vs seasonal|Seasonal comparison not published/)
        .first(),
    ).toBeVisible();
  });

  test('The store-versus-sell preview shows its assumptions and never promises a price.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the store-or-sell card shows a carry table and says "not a promise", but it has no assumption list, estimate label or spoilage-risk pill',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Store or sell?')).toBeVisible();
    await expect(office.getByText(/spoilage risk/i).first()).toBeVisible();
  });

  test('The settlement ticket itemizes every adjustment from quote to net.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the sale wizard shows a summary estimate and says grade, dockage and fees settle later; there is no itemized ticket from quote to net',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided sale' }).click();
    await expect(
      office.getByText(/final grade, dockage and fees settle/i),
    ).toBeVisible();
    await expect(office.getByText(/Moisture shrink/i).first()).toBeVisible();
  });

  test('A sale can be made from the keyboard alone and read by a screen reader.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the global shortcuts work, but the sale wizard is not proven keyboard-complete and the settlement ticket has no table name a screen reader can read',
    );
    await startFarm(page);
    await keyboardShortcuts(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided sale' }).click();
    await expect(
      office.getByRole('table', { name: /settlement ticket/i }),
    ).toBeVisible();
  });

  test('Replaying the same seed reproduces the same price path and the same sale outcome.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the same seed does reproduce the opening quotes, but there is no replay of a sale outcome and the UI offers no replay control',
    );
    const request = page.request;
    const first = await createSession(request, { seed: 'ux-seasonal-replay' });
    try {
      const second = await createSession(request, {
        seed: 'ux-seasonal-replay',
      });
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
          'the same seed opens with the same quotes',
        ).toEqual(await read(first.sessionId));
      } finally {
        await request.delete(
          `/api/sessions/${encodeURIComponent(second.sessionId)}`,
        );
      }
    } finally {
      await request.delete(
        `/api/sessions/${encodeURIComponent(first.sessionId)}`,
      );
    }
    await page.goto('/game');
    await expect(
      page.getByRole('button', { name: /replay/i }).first(),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or commodity id appears on the board, the lot card or the sell dialog; each commodity reads with its plain name.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the board and lot table print the raw productId in monospace; a plain product name is only an optional secondary label',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    await plainLanguage(page);
    await noEngineIds(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/^Saleable lots \(/).first()).toBeVisible();
  });

  test('The sell dialog shows the current quote and seasonal position next to the quantity choice, and the deal (fees, net, cash after) before commitment.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the sell form shows a price ladder and estimate but no seasonal position beside the quantity, and no cash-after line',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided sale' }).click();
    await expect(office.getByText(/cash after/i).first()).toBeVisible();
  });

  test('Quantity is bounded by the lot, the `bu`/`%` toggle shows the remainder, and a missing close shows "no price yet" with a disabled, explained action instead of $0.00.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: quantity is bounded and the remainder is shown, but there is no bu/% toggle and a missing close is not surfaced as "no price yet"',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided sale' }).click();
    await expect(office.getByText(/Leaves .* in storage/i).first()).toBeVisible();
    await expect(office.getByRole('button', { name: /bu|%/ }).first()).toBeVisible();
    await expect(office.getByText(/no price yet/i).first()).toBeVisible();
  });

  test('Every sale ends in an in-dialog receipt with the seasonal note, and `Do another` returns to a reset form.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the action receipt has "Do another", but no seasonal note is recorded and there is no reset-form assertion for a sale',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided sale' }).click();
    await expect(office.getByText(/sold .* before the harvest/i).first()).toBeVisible();
  });

  test('At 360 px the sell dialog and the board have no horizontal overflow, and axe is clean for serious/critical with the dialog open.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the board and wizard are checked here, but no 360 px guarantee is published for the sell dialog and axe is run against the office dialog',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided sale' }).click();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(office.getByText(/no price yet/i).first()).toBeVisible();
  });
});
