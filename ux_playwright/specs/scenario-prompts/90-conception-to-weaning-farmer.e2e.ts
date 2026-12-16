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
 *
 * Analysis (Partially supported): the Animals desk has an accessible tabbed
 * herd page with a reproduction readout, a shared sale-gate banner, mineral
 * withdrawal checks and catalog actions for breed, assist and colostrum, but
 * there is no breeding calendar, pregnancy timeline with gestation day or loss
 * band, no calving pen with dystocia risk and method fees, no newborn tray with
 * hours left, and no weaning card.
 *
 * Results (prompt_results/agent-readiness-v6/conception-to-weaning-farmer):
 * partially functional; breeding, gestation, calving, colostrum and the shared
 * sale gates execute, but CW-08 lets unassisted calving ignore dystocia, CW-01
 * banks a colostrum newborn for a lost calf and CW-04 reopens a lost pregnancy
 * with no notice.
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
    await expect(office.getByText('Herd board').first()).toBeVisible();
    test.fail(
      true,
      'gap: Breed a herd is a generic catalog form - no condition gate, service fee or conception band is previewed before commit; Results CW-02 (Medium) lets the caller declare the nitrogen tank level and CW-03 (Medium) makes a same-phase retry reuse the same seeded draw while still charging the fee',
    );
    await expect(office.getByText(/conception band/i).first()).toBeVisible();
  });

  test("A protocol's AI date is shown exactly and not implied to resolve the next Night.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board').first()).toBeVisible();
    test.fail(
      true,
      'gap: the sync protocol is a select in a generic form - its published AI date and the "resolves at Night, not next Night" rule are never shown before booking',
    );
    await expect(office.getByText(/AI date/i).first()).toBeVisible();
    await expect(office.getByText(/not the next Night/i).first()).toBeVisible();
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
    test.fail(
      true,
      'gap: the reproduction timeline shows only breeding status, days bred, calving due and lactation day - no gestation day, loss band or birth-day authority marker; Results stage 3 confirms the species window is the single due-date authority and a caller-supplied gestation length is echoed as ignored',
    );
    await expect(office.getByText(/birth day source|birth authority/i).first()).toBeVisible();
  });

  test('Dystocia risk is visible with the assist window, method fees and outcome bands before an assist is confirmed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board').first()).toBeVisible();
    test.fail(
      true,
      'gap: Assist a birth offers only method and operator inputs - dystocia risk, its inputs, the assist window, method fees and outcome bands are engine-side only; Results CW-08 (High) shows unassisted calving never consults dystocia risk and CW-09 (Medium) publishes no assist-window alert',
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
      'gap: there is no newborn tray - the litter panel shows a head count, no per-calf hours left, and no missed-calf accounting with its survival effect; Results CW-01 (Medium) shows a lost calf still banks a colostrum newborn and a full reserve, and CW-05 keeps mortalityCheck as a dead compatibility shim beside the live dailyMortality path',
    );
    await expect(office.getByText(/hours left/i).first()).toBeVisible();
  });

  test('Copper or treatment withdrawal blocks the correct sale outlets with the release day.', async ({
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
    // The shared sale-gate banner already lists its gates in engine order...
    await expect(office.getByRole('region', { name: 'Sale gate' }).first()).toBeVisible();
    // ...but names no outlet and no release day for a withdrawal.
    test.fail(
      true,
      'gap: the sale gate names the block but not the outlet it blocks, and not the release day; the withdrawal is not attributed to a copper or treatment record',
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
    // The sell tab shows the gate banner and the cull quote...
    await expect(office.getByRole('region', { name: 'Cull quote' })).toBeVisible();
    // ...but there is no outlet comparison and no price-rejection note.
    test.fail(
      true,
      'gap: there is no outlet picker or shared-gate comparison, so identical gates across outlets and caller-price rejection cannot be checked; Results stage 6 verifies one livestockSaleGate serves sell, product sale and processing, with caller wean age/weight ignored',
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
      'gap: the Animals desk has no reproduction season summary - the season recap is score, weather and pasture with no reproductive tally; Results CW-10 (Medium, economic) shows the managed-versus-neglected comparison is confounded by CW-01, CW-03 and CW-08',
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
      'gap: there is no breeding, calving or colostrum form on the desk, so no method, sire, protocol, outlet or calf picker exists and litres have no bounds',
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
      'gap: no action preview puts current state beside a choice, and no fee/band/risk/net deal is restated before commitment',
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
    await expect(office.getByText(/release day/i).first()).toBeVisible();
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
      'gap: there is no per-calf newborn row, so a calf with no colostrum reading has no "not yet measured" state; Results CW-01 means a calf that died at birth can still be shown as feedable',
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
      'gap: there is no calving pen surface to render at 360 px or axe-scan - the desk has no calving pen card',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: /calving pen/i }),
    ).toBeVisible();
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
      'gap: no protocol can be booked and no withdrawal sale can be attempted from the desk, so neither the published AI date nor a refusal with its release day can be observed; Results CW-04 (Medium) shows a gestation loss reopens the dam with no notice, and CW-06 leaves the forecast parturition item unretired',
    );
    await expect(office.getByText(/published AI date/i).first()).toBeVisible();
    await expect(office.getByText(/release day/i).first()).toBeVisible();
  });
});
