import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import {
  openOffice,
  submitTurn,
  turnContext,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Honest-advice reader - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Advice inbox card on the farm desk, the
 * advisor detail drawer, the source catalog and the settlement check card in
 * the season journal.
 *
 * Analysis (Partially supported): Partially supported. The Info desk now shows
 * advice reads with age, confidence, a source catalog and a settlement check
 * inside an evidence drawer, but the tip still prints a raw source id and
 * unitless numbers, the form asks for a source id by hand, and there is no fee
 * preview, pin or field-scoped settlement join.
 *
 * Results (prompt_results/agent-extra-readiness/information/honest-advice-reader-farmer):
 * 5 stages work (tool exposure, source catalog, observation shape, bias,
 * settlement), 2 partial (orientation, evidence), 1 broken (error
 * reconstruction); findings 1 high (AD-01 the published run seed makes the
 * advice noise - and the concealed truth - recomputable), 1 medium (AD-04 no
 * automated non-reconstruction evidence), 2 low (AD-02, AD-03).
 */
const prompt = loadPrompt('extra-prompts/information/01-honest-advice-reader-farmer.md');

const EMPTY_INBOX =
  'No active advice reads. Ask a source for advice to fill the inbox.';

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every advice row shows its source, confidence and age.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Advice inbox')).toBeVisible();
    await expect(office.getByRole('heading', { name: 'Advice reads' })).toBeVisible();
    await expect(office.getByText(EMPTY_INBOX)).toBeVisible();
    test.fail(
      true,
      'gap: no advice read exists on a starter farm, so source, confidence and age cannot be checked together on a row',
    );
    await expect(office.getByText(/\d+d old|age unknown/).first()).toBeVisible();
    await expect(office.getByText(/confidence/).first()).toBeVisible();
  });

  test('No screen, tooltip or journal line exposes the concealed truth, directly or by reconstruction.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: the evidence drawer that guarantees the withheld value cannot be solved is not reachable from the desk - no read is open, and the inbox carries only a per-read "Withheld" note, never the drawer statement',
    );
    await expect(
      office.getByText(/kept by the farm office/i),
    ).toBeVisible();
  });

  test('A tip without a published error shows an honest qualitative state, not a made-up number.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      "gap: the drawer prints \"not published\" for a missing error, but the prompt's qualitative state (\"does not publish a numeric error - treat the tip as qualitative\") is not rendered anywhere",
    );
    await expect(
      office.getByText(/treat the tip as qualitative/i),
    ).toBeVisible();
  });

  test('Settlement checks compare advice with realized outcomes on the same field.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      "gap: no settlement check card exists in the journal, and the drawer's outcome block only appears when the engine resolves an outcome for the topic - the join is by topic, not by field; stage 7 shows settlement never consumes advice truth, but a tip can be compared with another field's outcome",
    );
    await expect(office.getByText(/realized value/i)).toBeVisible();
  });

  test("No advisor id, tip id or raw tool name appears in the inbox, drawer or journal; sources read as the catalog's name and topic.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Sources & plans' }).click();
    await expect(
      office.getByRole('heading', { name: 'Source catalog' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the source catalog names each advisor by a title-cased id plus kind, the inbox row prints the raw source id in mono, and the last-heard day is not published',
    );
    await expect(office.getByText(/last heard .*day \d+/i)).toBeVisible();
  });

  test("The settlement-day input is bounded to the field's settlement window and defaults to the next settlement; confidence and error are display-only with units.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: there is no settlement-day input at all - the resolved day is read-only in the drawer - and the error band carries no unit such as t/ha',
    );
    await expect(office.getByLabel(/settlement day/i)).toBeVisible();
  });

  test('The "Ask again" preview shows fee or wait, accuracy band and bias before the player spends, and the drawer keeps a receipt afterwards.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Advice inbox')).toBeVisible();
    // Results (stage 2): get_advice is advertised in every phase and is not a
    // read-only tool - a paid read posts a ledger entry and consumes owner
    // hours, so the dialog has a real fee to preview.
    const sessionId = new URL(page.url()).searchParams.get('session') ?? '';
    const context = await turnContext(page.request, sessionId);
    const advice = context.tools?.find((tool) => tool.name === 'get_advice');
    expect(advice, 'the advice authority is advertised').toBeDefined();
    expect(advice?.readOnly, 'a paid advice read is a mutation').toBe(false);
    test.fail(
      true,
      'gap: there is no "Ask again" control, no fee-or-wait preview with accuracy band and bias, and no receipt in the drawer; AD-02: the published handoff says buy_machine reads adviceReadId but it reads only recommendationId, and get_advice silently ignores recommendationId',
    );
    await expect(
      office.getByRole('button', { name: /ask again/i }),
    ).toBeVisible();
  });

  test('A test asserts that published error plus a later outcome cannot reconstruct the concealed truth.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Advice inbox')).toBeVisible();
    // Results (stage 5, AD-01): the run seed is published by get_run_config,
    // and the advice noise is a stateless hash of that seed plus published
    // coordinates, so the value equation is invertible for concealed truth.
    const sessionId = new URL(page.url()).searchParams.get('session') ?? '';
    const config = await submitTurn(page.request, sessionId, [
      { name: 'get_run_config' },
    ]);
    expect(config.ok, 'the run config is readable').toBe(true);
    expect(
      typeof config.results[0]?.details?.['runConfig.weatherSeed'],
      'the run seed is published to the player',
    ).toBe('string');
    test.fail(
      true,
      'gap: no advice read can be opened, so the error band and the realized outcome are never shown together with the withheld marker; the desk never states that the error is a band, not an equation; AD-01: the seed is public and the noise draw is recomputable, so truth = rounded / (1 + bias + noise x (1 - accuracy)) solves the concealed value',
    );
    await expect(office.getByText(/band, not an equation/i)).toBeVisible();
  });

  test('At 360 px the inbox, catalog and drawer have no horizontal overflow, and axe is clean with the drawer open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Advice inbox')).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: no advice drawer can be opened, and the shared button size is h-8 (32 px), below the 44 px target the prompt promises for the crests, chips and pin buttons',
    );
    const shortTargets = await office
      .locator('button:visible')
      .evaluateAll((buttons) =>
        buttons
          .map((button) => Math.round(button.getBoundingClientRect().height))
          .filter((height) => height > 0 && height < 44),
      );
    expect(shortTargets, 'every target is at least 44 px tall').toEqual([]);
    await expect(page.getByRole('dialog', { name: /^Advice · / })).toBeVisible();
  });
});
