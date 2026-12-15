import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Cooperative representative (Prairie Growers Co-op) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Co-op card in Neighbours, the Membership
 * panel, the Delivery contract tracker, the Capital call banner and the
 * Patronage statement.
 *
 * Analysis (Partially supported): the co-op exists as a counterparty with a
 * standing band, and patronage, retained equity, capital call and due day are
 * already read into the Money desk while patronage also appears as a Market
 * slice, and join/deliver/pay-call/leave are reachable as generic forms; but
 * there is no co-op card, membership panel, capital-call banner, delivery
 * tracker, premium preview or patronage statement, and the competing farm is
 * never labelled.
 */
const prompt = loadPrompt('plan-prompt/workers-13-cooperative-representative.md');

/** Open the Farm office on one desk and return the dialog. */
async function desk(page: Page, tab: string) {
  await openOffice(page, tab);
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can join the co-op, deliver grain and see a premium without reading JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    // The co-op is already a first-class record family in the directory.
    await expect(office.getByText('Co-op records')).toBeVisible();
    await expect(
      office.getByPlaceholder('Search neighbours, competitors, co-ops…'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no co-op card or membership panel - the co-op is a chip count and a record row, with no Join action, delivery tracker or premium preview (the premium is computed at delivery and shown only in the result)',
    );
    await expect(
      office.getByRole('button', { name: /join the co-?op/i }),
    ).toBeVisible();
    await expect(office.getByText(/premium/i).first()).toBeVisible();
  });

  test('A capital call shows amount, due date and consequence before the player acts.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Money');
    // The obligation itself is already on the Money desk, as two labelled rows.
    await expect(office.getByText('Co-op capital')).toBeVisible();
    await expect(office.getByText('Capital call')).toBeVisible();
    await expect(office.getByText('Due day')).toBeVisible();
    test.fail(
      true,
      'gap: the capital call is four cells in a Finance panel - no banner, no days-left countdown and no consequence of missing it',
    );
    await expect(office.getByText(/days left/i).first()).toBeVisible();
    await expect(
      office.getByText(/if missed|written down|standing/i).first(),
    ).toBeVisible();
  });

  test('The co-op and the competing NPC farm are never conflated in any screen.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    // Both are counted separately in the directory chips...
    await expect(office.getByText('Co-op records')).toBeVisible();
    await expect(office.getByText('Competitor records')).toBeVisible();
    // ...but the standings table mixes every kind in one list.
    await expect(
      office.getByRole('columnheader', { name: 'Kind' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the co-op and the competing farm share the same record tables (competitorRows matches neighbour|competitor) - there is no Co-op card and no "Competing farm" label',
    );
    await expect(
      office.getByRole('heading', { name: /co-?op card/i }),
    ).toBeVisible();
    await expect(office.getByText(/competing farm/i).first()).toBeVisible();
  });

  test('Missing a call or a delivery has a visible penalty and a recovery path.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Money');
    await expect(office.getByText('Capital call')).toBeVisible();
    test.fail(
      true,
      'gap: no missed-call or missed-delivery penalty, equity write-down or repair card is rendered anywhere',
    );
    await expect(
      office.getByRole('button', { name: /pay late|rebuild standing/i }).first(),
    ).toBeVisible();
  });

  test("Equity is visible in the membership panel and reflected in the farm's value.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Money');
    // Equity is published today, as one conditional row.
    await expect(office.getByText('Retained equity')).toBeVisible();
    test.fail(
      true,
      'gap: no Membership panel - retained equity is one conditional Finance row with no haircut, calls or "not spendable" note tying it to farm value',
    );
    await expect(
      office.getByRole('heading', { name: /membership/i }),
    ).toBeVisible();
  });

  test('A non-conforming lot cannot collect the premium.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Money');
    // Patronage is the only premium-shaped number the dashboard publishes.
    await expect(office.getByText('Patronage')).toBeVisible();
    test.fail(
      true,
      'gap: no delivery contract grade requirement, no premium preview and no premium refusal for a non-conforming lot',
    );
    await expect(
      office.getByText(/doesn.t meet the contract grade|premium won.t be paid/i).first(),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or co-op id appears on the membership panel; equity rows say what they are and whether they are spendable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Money');
    await plainLanguage(page);
    // The row says what it is...
    await expect(office.getByText('Retained equity')).toBeVisible();
    test.fail(
      true,
      'gap: no Membership panel exists, and the equity row carries no "not spendable" note beside the haircut',
    );
    await expect(
      office.getByRole('heading', { name: /membership/i }),
    ).toBeVisible();
    await expect(office.getByText(/not spendable/i).first()).toBeVisible();
  });

  test('Capital call amount, due date, funding source and consequence are all visible before Pay, and the cash after paying is previewed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Money');
    await expect(office.getByText('Capital call')).toBeVisible();
    await expect(office.getByText('Due day')).toBeVisible();
    test.fail(
      true,
      'gap: there is no Pay action, no funding-source picker (cash versus reserve) and no cash-after preview for a capital call',
    );
    await expect(
      office.getByRole('button', { name: /^pay/i }).first(),
    ).toBeVisible();
    await expect(office.getByText(/cash after/i).first()).toBeVisible();
  });

  test('Every delivery, call payment or patronage read ends in an in-dialog receipt with the settled lines and a "Do another" action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    // Patronage is published as an engine slice, with no statement behind it.
    await expect(office.getByText('Co-op patronage')).toBeVisible();
    test.fail(
      true,
      'gap: the co-op exposes no delivery, call-payment or patronage-read action, so the in-dialog receipt with settled lines and "Do another" is unreachable',
    );
    await expect(
      office.getByRole('heading', { name: /patronage statement/i }),
    ).toBeVisible();
  });

  test('Missing values (unposted patronage, pending equity) read "not published yet", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Money');
    await expect(office.getByText('Co-op capital')).toBeVisible();
    // Missing cells already say they are missing, just with other words.
    await expect(
      office.getByText(/not reported|No co-op capital reported/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: missing co-op values render "not reported" or "No co-op capital reported.", never "not published yet"',
    );
    await expect(office.getByText(/not published yet/i).first()).toBeVisible();
  });

  test('At 360 px the panel and tracker do not overflow horizontally, axe is clean of serious/critical violations, and a test names the premium-only-on-conforming-grade behaviour.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no delivery contract tracker or premium grade gate to exercise the premium-only-on-conforming-grade behaviour',
    );
    await expect(
      office.getByRole('heading', { name: /delivery contract tracker/i }),
    ).toBeVisible();
    await expect(office.getByText(/premium/i).first()).toBeVisible();
  });
});
