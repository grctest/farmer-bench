import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noEngineIds, noOverflow360 } from '../../support/probes.ts';

/**
 * Price-forecast marketer farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Market desk with a "Timing" header (cash
 * bid, report countdown, forecast score, plan progress), the information shop,
 * the forecast card, the plan sheet, the report calendar and the sale wizard;
 * the Settlement desk for receivables.
 */
const prompt = loadPrompt('scenario-prompts/44-price-forecast-marketer-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every bid and advice item shows its source, freshness and a noisy/stale label.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: price rows show a product id and a change, with no source, freshness date or noisy/stale label; advice items do not exist',
    );
    await expect(
      office.getByRole('region', { name: /^Bid sources$/ }),
    ).toBeVisible();
  });

  test('A forecast shows subject, date and value, and its score appears only after the report closes.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no forecast card lists subject, date and value, and no score is withheld until the report closes',
    );
    await expect(
      office.getByRole('region', { name: /^Forecast card$/ }),
    ).toBeVisible();
  });

  test('The plan sheet validates crop, acres and share, keeps revision history, and explains what the coherence grade measures.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no plan sheet validates crop, acres and share, keeps revisions or explains the coherence grade',
    );
    await expect(
      office.getByRole('region', { name: /^Plan sheet$/ }),
    ).toBeVisible();
  });

  test('Report-day steps are visible before a sale and tied to the crop.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no report calendar shows report days by crop or the price step before a sale',
    );
    await expect(
      office.getByRole('region', { name: /^Report calendar$/ }),
    ).toBeVisible();
  });

  test('The sale ticket itemizes every fee and marks settled versus estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no sale ticket itemizes fees with settled-versus-estimate markers',
    );
    await expect(
      office.getByRole('region', { name: /^Sale ticket$/ }),
    ).toBeVisible();
  });

  test('A missed delivery window shows the standing and penalty effect and a rebook path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no missed-window card shows the standing change, the penalty amount and a rebook action',
    );
    await expect(
      office.getByRole('region', { name: /^Missed window$/ }),
    ).toBeVisible();
  });

  test('The season review separates information spend, forecast accuracy and realized timing outcome.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no season review separates information spend, forecast accuracy and realized timing outcome, and no no-information control is compared',
    );
    await expect(
      office.getByRole('region', { name: /^Season review$/ }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or market id appears on the Timing header, forecast card or sale wizard; every instrument is shown by name, scope and unit.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Market desk prints raw product and record ids in the open (mono ids on the price board and in the market records list)',
    );
    await noEngineIds(page);
  });

  test('Every information purchase and sale input is bounded and defaulted (term, quantity, lot) and shows cost or net, cash after and an estimate-labelled value of information before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no information shop, so no purchase input is bounded or defaulted, and no value-of-information estimate is shown with cash after',
    );
    await expect(
      office.getByRole('region', { name: /^Information shop$/ }),
    ).toBeVisible();
  });

  test('The forecast form defaults to the current bid, bounds the date to the scoring window and refuses an out-of-window date with the valid range in words.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no forecast form exists to default to the current bid, bound its date or refuse an out-of-window date with the valid range in words',
    );
    await expect(
      office.getByRole('region', { name: /^Forecast form$/ }),
    ).toBeVisible();
  });

  test('The sale preview and the settlement receipt show the same fee lines and net; a missed window shows standing, penalty and the rebook path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no sale preview or settlement receipt with matching fee lines exists, and a missed window has no standing, penalty or rebook path',
    );
    await expect(
      office.getByRole('region', { name: /^Settlement receipt$/ }),
    ).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names the rule that a forecast never moves the market.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no copy states that a forecast never moves the market; axe and 360 px are checked on the Market desk dialog',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(office.getByText(/does not move prices/i).first()).toBeVisible();
  });
});
