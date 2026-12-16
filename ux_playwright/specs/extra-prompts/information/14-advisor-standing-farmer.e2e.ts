import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';

/**
 * Advisor-standing farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the advisor shelf on the farm desk, the
 * advice row's weighting chip, the standing detail card and the decision trail
 * on the field card.
 *
 * Analysis (Partially supported): The engine already computes a standing band
 * and a weighting, publishes both on get_advice, and the inbox renders a
 * band/weight chip on the result; but there is no advisor shelf, no standing
 * detail, no compare view, no pre-commit weighting chip, and the standing the
 * player can actually see is the farm's credit band or a counterparty's trust
 * score, not an advisor's track record.
 *
 * Results (prompt_results/agent-extra-readiness/information/advisor-standing-farmer):
 * verdict ready-with-findings on the truth guard, not-ready on the live trust
 * signal claim, across 8 audited stages; findings 2 high (A1 standingWeight is
 * prose, not advice weighting, A2 "advisor standing" is the farm's own credit
 * standing), 2 medium (A3 groundedValue truth is persisted in canonical state,
 * A4 no evidence the band changes a decision), 2 low (A5, A6).
 */
const prompt = loadPrompt('extra-prompts/information/14-advisor-standing-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every advisor shows a standing band and the advice row shows the weight applied.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Sources & plans' }).click();
    await expect(office.getByText('Source catalog')).toBeVisible();
    test.fail(
      true,
      'gap: the source catalog shows accuracy, bias, cost and lag, but no advisor carries a standing band and no advice row shows a weight applied - A2: the only band is the farm\'s own credit standing, and A1: standingWeight is interpolated into prose only',
    );
    await expect(office.getByText(/weighted by standing/i).first()).toBeVisible();
  });

  test("No advice payload reveals the engine's hidden truth.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Sources & plans' }).click();
    const catalog = office
      .locator('[data-slot="card"]')
      .filter({ hasText: 'Source catalog' })
      .first();
    await expect(catalog).toBeVisible();
    expect(
      await catalog.innerText(),
      'no hidden truth value is published in the catalog',
    ).not.toMatch(/hidden truth|true value/i);
    // Results (stage 5): the truth guard holds for advice observations - the
    // catalog publishes accuracy and bias as a record, explicitly not truth.
    await expect(
      catalog.getByText(/published record, not a guarantee/i),
      'accuracy and bias are labelled a record, not truth',
    ).toBeVisible();
    test.fail(
      true,
      'gap: the withheld-truth marker exists only inside a per-tip Evidence drawer, which cannot be opened without an advice row; no always-visible payload boundary marks the truth withheld - A3 also persists the request-time truth as groundedValue in canonical state',
    );
    await expect(office.getByText(/Withheld: the field truth/i)).toBeVisible();
  });

  test('A standing-weighted recommendation can change a real work order.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: no advice row is weighted by standing and no recommendation is linked to a work order - A1 shows the weight never enters an advice value, source choice, error band or work-order gate, and get_advice reports standingEffect: none',
    );
    await expect(office.getByText(/on .+('s|’) advice/i).first()).toBeVisible();
  });

  test('Confirmed and contradicted outcomes visibly move the band.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: no advice outcome can be marked confirmed or contradicted, so no band can move - there is no per-advisor track record at all (A2), only the farm credit band',
    );
    await expect(office.getByText(/confirmed tips|band (rose|fell)/i)).toBeVisible();
  });

  test('No raw advisor id, tool name or JSON appears on the shelf, advice row or standing card; ids live only in a hover title or the manual form.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Sources & plans' }).click();
    const catalog = office
      .locator('[data-slot="card"]')
      .filter({ hasText: 'Source catalog' })
      .first();
    await expect(catalog).toBeVisible();
    expect(
      await catalog.innerText(),
      'no JSON in the source catalog',
    ).not.toMatch(/[{[]\s*"[^"]+"\s*:/);
    test.fail(
      true,
      'gap: the catalog prints each source id (title-cased) plus its raw kind, and the advice row repeats the raw source id in monospace; there is no standing card',
    );
    await expect(office.getByText('Standing detail')).toBeVisible();
  });

  test('The standing band is always shown with its sample size and a word, never colour or a bare meter.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Sources & plans' }).click();
    await expect(office.getByText('Source catalog')).toBeVisible();
    test.fail(
      true,
      'gap: no standing band or meter is rendered, so no band word or sample size accompanies one - the band that exists is derived from cash, debt and the operating line (advisories.ts:38-51), with no advisor sample behind it',
    );
    await expect(office.getByText(/\(\d+ tips?\)|based on \d+ tips/i)).toBeVisible();
  });

  test('The advice row shows the advisor, band, weight and age before the work order is queued, and the receipt repeats them after.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Advice reads')).toBeVisible();
    await expect(
      office.getByText(/No active advice reads|estimate/).first(),
      'the advice row labels itself an estimate or the inbox is honestly empty',
    ).toBeVisible();
    test.fail(
      true,
      'gap: an advice read shows source, confidence and age, but no band or weight, and no receipt repeats them after a work order',
    );
    await expect(office.getByText(/weighted by standing/i).first()).toBeVisible();
  });

  test('A keyboard-only player can reach the shelf, open a standing card, compare two advisors and Escape back to the shelf with focus restored.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Sources & plans' }).click();
    await expect(office.getByText('Source catalog')).toBeVisible();
    test.fail(
      true,
      'gap: there is no advisor shelf or standing detail card to open, compare or Escape back from',
    );
    await expect(
      office.getByRole('button', { name: /standing/i }).first(),
    ).toBeVisible();
  });

  test('A test names the weighting behaviour: the same question yields different emphasis for two different bands.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Advice reads')).toBeVisible();
    test.fail(
      true,
      'gap: advice is never weighted by standing, so the same question cannot yield different emphasis for two bands - A4: no test or probe compares a decision across bands',
    );
    await expect(
      office.getByText(/weighted by standing: (strong|moderate|light)/i),
    ).toBeVisible();
  });
});
