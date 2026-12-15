import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Conception-to-weaning farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Animals desk with a Breeding calendar;
 * the pregnancy timeline; the calving pen; the newborn tray; the weaning and
 * sale ticket; the season summary.
 */
const prompt = loadPrompt('scenario-prompts/90-conception-to-weaning-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Breeding shows the condition gate, fee and conception band before commit.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await expect(
      office.getByRole('tablist', { name: 'Herd page sections' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the opening herd has no Breeding tab at all, so there is no breeding action with a condition gate, fee or conception band before commit',
    );
    await expect(office.getByText(/conception band/i).first()).toBeVisible();
  });

  test("A protocol's AI date is shown exactly and not implied to resolve the next Night.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await expect(
      office.getByRole('tablist', { name: 'Herd page sections' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the opening herd has no Breeding tab and no protocol booking, so its published AI date is never shown and nothing distinguishes it from next-Night resolution',
    );
    await expect(office.getByText(/AI date/i).first()).toBeVisible();
  });

  test('The pregnancy timeline names the single authority that sets the birth day.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await expect(
      office.getByRole('tablist', { name: 'Herd page sections' }),
    ).toBeVisible();
    // The herd page has no pregnancy timeline for this species at all.
    test.fail(
      true,
      'gap: the opening herd has no Breeding tab or pregnancy timeline, so nothing can name the single authority that sets the birth day',
    );
    await expect(office.getByText(/birth day source|birth authority/i).first()).toBeVisible();
  });

  test('Dystocia risk is visible with the assist window, method fees and outcome bands before an assist is confirmed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await expect(
      office.getByRole('tablist', { name: 'Herd page sections' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the opening herd has no Breeding tab and no calving pen card, so dystocia risk, the assist window, method fees and outcome bands are never shown before an assist',
    );
    await expect(office.getByText(/dystocia/i).first()).toBeVisible();
  });

  test('A newborn shows hours left in the colostrum window, and a missed calf is accounted for with its effect.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await expect(office.getByText('Herd page').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no newborn tray, so no calf shows hours left and a missed calf is never accounted for with its survival effect',
    );
    await expect(office.getByText(/hours left/i).first()).toBeVisible();
  });

  test('Copper or treatment withdrawal blocks the correct sale outlets with the release day.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The sale block and days remaining are already stated...
    await expect(office.getByText(/blocks this sale/i).first()).toBeVisible();
    await expect(
      office.getByText(/day(\(s\))?s? remaining/i).first(),
    ).toBeVisible();
    // ...but no outlet and no release day are named.
    test.fail(
      true,
      'gap: the sale block names no outlet and no release day, and does not attribute the block to a copper or treatment withdrawal',
    );
    await expect(office.getByText(/release day/i).first()).toBeVisible();
  });

  test('Every sale outlet enforces the same gates, rejects caller prices, and posts cash once.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await office.getByRole('tab', { name: 'Sell' }).click();
    // The Sell tab shows the gate banner and cull quote...
    await expect(office.getByRole('region', { name: 'Cull quote' })).toBeVisible();
    // ...but there is no outlet comparison and no price rejection note.
    test.fail(
      true,
      'gap: there is no outlet picker or shared-gate comparison, so the same gates across outlets and caller-price rejection cannot be checked',
    );
    await expect(
      office.getByRole('combobox', { name: /outlet/i }),
    ).toBeVisible();
  });

  test('The season summary separates technical support from economic viability.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Animals desk has no reproduction season summary separating technical support from economic viability',
    );
    await expect(
      office.getByRole('region', { name: /season summary/i }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON, herd id or lot id appears on the Animals desk; dams read by name and tag, and an id is secondary text only.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board').first()).toBeVisible();
    test.fail(
      true,
      'gap: the herd board leads with a raw herd id in mono and offers no dam picker reading by name and tag',
    );
    await expect(office.getByRole('combobox', { name: /dam/i })).toBeVisible();
  });

  test('Method, sire, protocol, outlet and calves are pickers or selects; litres are bounded by reserve and defaulted; head, weight and price are read-only engine values.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no breeding, calving or colostrum form, so no method, sire, protocol, outlet or calf picker exists and litres have no bounds',
    );
    await expect(
      office.getByRole('combobox', { name: /method|sire|protocol|outlet/i }),
    ).toBeVisible();
  });

  test('Each preview shows the current state (condition, gestation day, hours left, cash) beside the choice, and the deal - fee, conception band, assist risk, sale net - before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no action preview exists, so current state never sits beside a choice and no fee/band/risk/net deal is restated before commitment',
    );
    await expect(office.getByText(/conception band/i).first()).toBeVisible();
  });

  test('Every action ends in an in-dialog receipt with `Do another`; a sale refusal names the failing gate and its release day.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no receipt with `Do another` exists, and the sale block names no failing gate with its release day',
    );
    await expect(office.getByText(/Do another/).first()).toBeVisible();
  });

  test('A calf with no colostrum reading is worded "not yet measured", never shown as fed or as zero hours.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no newborn row, so a calf with no colostrum reading has no "not yet measured" state',
    );
    await expect(office.getByText(/not yet measured/i).first()).toBeVisible();
  });

  test('The desk and calving pen render at 360 px without horizontal overflow and pass axe with no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no calving pen surface to render at 360 px or axe-scan; the desk has no calving pen card',
    );
    await expect(
      office.getByRole('region', { name: /calving pen/i }),
    ).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });

  test('A test names the behaviour: a protocol booking shows its published AI date and does not resolve the next Night, and a sale with an active withdrawal is refused with the release day.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no protocol can be booked and no sale can be attempted, so neither the published AI date nor a withdrawal refusal with its release day can be observed',
    );
    await expect(office.getByText(/published AI date/i).first()).toBeVisible();
  });
});
