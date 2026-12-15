import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Florist direct bunch sales - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Florist" buyer card in the Market board,
 * a Bunch Lot screen, standing badge on the buyer card, and suggestion cards
 * ("Your zinnias are ready to bunch", "The florist has capacity left today").
 */
const prompt = loadPrompt('sales-prompts/59-florist-direct-bunch-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can bunch and sell flowers to the florist without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/florist bench/i)).toBeVisible();
    await plainLanguage(page);
  });

  test('The price breakdown shows base, grade, standing and labour before the sale is confirmed.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the florist bench shows a grade ladder but no sale breakdown with base, grade, standing premium and labour',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/standing premium/i)).toBeVisible();
    await expect(office.getByText(/bunching labour/i)).toBeVisible();
  });

  test('An off-grade bunch is blocked with a named reason and a next action.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: a cull lot is not disabled with "grade not accepted" and no Route to compost action is offered.',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/grade not accepted/i)).toBeVisible();
    await expect(
      office.getByRole('button', { name: /route to compost/i }),
    ).toBeVisible();
  });

  test('The daily bunch capacity is visible before and after each sale.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the bench shows no sold/limit capacity bar with a reset day, so capacity before and after a sale is not visible',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/\d[\d,]* \/ \d[\d,]* bunches/i)).toBeVisible();
  });

  test('Standing changes are shown with the delivery outcome that caused them.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no standing tab listing on-time, late or missed deliveries with the delta they caused',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/on-time|late|missed/i).first()).toBeVisible();
  });

  test('A price typed in by the player has no effect, and the UI says so.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no sale form states "The florist\'s price comes from the market"; there is no price field to type into',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(/price comes from the market/i),
    ).toBeVisible();
  });

  test('The result is visible in the journal/inbox and can be inspected from the buyer card.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the buyer card has no link to the sale receipt in the journal/inbox',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('link', { name: /journal|inbox/i }),
    ).toBeVisible();
  });

  test('A failed delivery leaves cash, inventory and standing unchanged and explains why.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: a failed florist settlement shows an engine code without an unchanged-state statement or plain reason',
    );
    await startFarm(page);
    const action = await openAction(page, 'florist');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    await expect(action.getByText(/nothing changed|no flowers were sold/i)).toBeVisible();
  });

  test('No lot id, buyer id or tool name appears on the buyer card or sale dialog; lots are picked from a named list.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: flower lots and records are shown with raw ids, and there is no buyer card with a named lot picker',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    await noEngineIds(page);
    await plainLanguage(page);
  });

  test('The quantity is bounded by lot and capacity, unit-labelled in bunches, and the price is read-only with the note that it comes from the market.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no bounded bunch quantity field, no capacity cap and no read-only market-price note',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/bunches/i).first()).toBeVisible();
    await expect(office.getByText(/read-only/i)).toBeVisible();
  });

  test('The full breakdown and remaining capacity are visible before Confirm, and an off-grade lot shows its reason.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Confirm step has no full breakdown or remaining capacity, and off-grade lots show no reason beside it',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/remaining capacity/i)).toBeVisible();
  });

  test('The sale ends in an in-dialog receipt that reconciles to the capacity bar and standing tab, with "Sell another lot".', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no florist sale receipt reconciling capacity and standing, and no Sell another lot action',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('button', { name: /sell another lot/i }),
    ).toBeVisible();
  });

  test('The sale flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no florist sale dialog with slot picker and quantity to keyboard through',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('button', { name: /sell bunches/i }),
    ).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
