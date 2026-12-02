# Investment scenarios: handoff to Bestiario

This branch adds two lean views to the existing case explorer:

- **6. Investment scenarios**, at `#/investment`, replaces the former Portfolio menu entry.
- **7. Compare portfolios**, at `#/compare`.

The first five views and their documentary JSON are preserved. The old Portfolio component remains in the source history and working tree for reference; the `#/portfolio` bookmark opens Investment scenarios. GitHub Pages continues to publish **main only**. This branch is not a production deployment.

## Run this branch

```sh
git clone --branch feature/investment-scenarios https://github.com/pportela1980/functional-repertoire-explorer.git
cd functional-repertoire-explorer
npm ci
npm run dev
```

Open the address printed by Vite (normally `http://127.0.0.1:5287/`) and choose tab 6 or 7. The dev command uses committed data; it does not require the private raw-data reference folders.

```sh
npm run test:investment
npm run typecheck
npm run build:pages
```

`npm run data` and the older `npm run build` remain available for the full data-preparation working copy; they require original reference packs that are deliberately not published in this repository. For integration, use the commands above. On GitHub Pages the existing workflow sets `BASE_PATH`; module paths are relative and require no hardcoded host.

## The interface contract

### Investment scenarios

Inputs: total budget in USD and allocation amounts across six uses. The same 18-month funding period, 12-month follow-up, starting hypothesis and joint-activation response equation apply throughout. Manual edits are drafts: **Run scenario** updates the results. Selecting a built-in example loads and runs it. Budget changes preserve allocation shares. Overspending disables the run rather than changing another allocation silently.

Outputs: the four capacity indices and six functional articulation indices at an inspectable month; a fixed-scale employment trajectory; average additional FTE during funding; total FTE at funding end; total FTE 12 months later. A small assumptions disclosure and a monthly economic explanation stay available. There is no optimizer, equation selector, calibration editor, external data fetch or LLM in this interface.

**Save and compare** keeps a local scenario and opens tab 7. Exports contain complete model configuration and input amounts; supplied result fields must never be treated as authoritative.

### Compare portfolios

The five examples are Training only, Projects only, Shared infrastructure, Operating continuity and Articulated mix. All use the same budget and numerical assumptions. Users select which lines to compare; the default shows all five. Saved portfolios join the same comparison only when their budget ceiling and model context match. Scenarios saved at a different budget can be opened or compared at their own budget.

The vertical axis stays 0–60 FTE. Funding ends at month 18 and follow-up ends at month 30. A no-new-funding reference is computed with exactly the same model assumptions. The comparison table exposes the allocation and the same three outcomes; Inspect opens the exact input combination in tab 6.

## What to copy

| Component | Purpose |
| --- | --- |
| `investment-model/engine.js` | Audited numerical engine, unchanged from Investment Lab 3.2.0. |
| `investment-model/response-models.js` | Numerical response equations; this integration fixes `configurations`. |
| `investment-model/employment-outcomes.js` | Funding-window mean and post-funding outcome definitions. |
| `investment-model/index.js` | Small, framework-independent integration API with validation and USD conversion. |
| `investment-model/index.d.ts` | TypeScript API types. |
| `investment-model/model-config.json` | Explicit numerical hypothesis, effects, lags, economics and source references. |
| `investment-model/portfolios.json` | Input allocations for the five examples; no hardcoded outcome curves. |
| `investment-model/reference-results.json` | Known outcomes used for compatibility verification. |
| `src/investment/` | React session state, charts and view styling. |
| `src/views/InvestmentScenarios.tsx`, `ComparePortfolios.tsx` | The two view components. |

The engine and adapter use plain ES modules without DOM, React or network access. Bestiario can reuse that core and implement the controls/charts in its own frontend. React is a reference implementation, not a requirement for using the model.

## Minimal API example

```js
import { presetDraft, runScenario } from './investment-model/index.js';

// Load these JSON files through your framework or configuration service:
// configuration = model-config.json; portfolios = portfolios.json.
const draft = presetDraft(configuration, portfolios.find(p => p.id === 'articulated'), 1000000);
const { scenario, reference, employment } = runScenario(configuration, draft);
// scenario.history: month 0 to 30; reference.history: matching zero-funding run.
// employment.averageAdditionalEmployment, employmentAtFundingEnd, employmentAfterFunding.
```

Public-facing input amounts use USD. The adapter divides them by 1,000 for the numerical engine. The JSON configuration contains all model settings; the wrapper passes them explicitly. Do not copy the pure engine's default settings instead of the configuration: its legacy default response equation differs from the joint-activation equation selected here.

## Documentary repertoire versus numerical hypothesis

The existing Necoclí content retains ten curated episodes and function counts M=6, K=9, C=9, S=1. These are counts of analytical readings, including gaps and proposals. They are **not** numerical capacities.

The initial model profile, link indices, investment coefficients, response requirements/weights/activation, decay, revenue, employment costs and example budgets are synthetic assumptions. The source episode IDs identify context and inspection routes; they do not calibrate those numbers. Simulation results are not written back as source observations.

The numerical model is configured for **Necoclí only**. The two tabs show an explicit unconfigured state for Urdaibai with a route back to its repertoire and a button to open Necoclí. Do not relabel or transfer Necoclí's economics to Urdaibai automatically. Source initiative/function filters do not constrain this aggregate model and are cleared when entering the investment views.

## Employment definitions

- Average additional employment: mean of funded minus reference monthly FTE over months 1–18.
- Funding-end employment: total scenario FTE at month 18.
- Post-funding employment: total scenario FTE at month 30.
- FTE are full-time-equivalent employment volumes, not distinct hires or the same named workers.

Revenue is potential monthly demand × delivery × collective response. A stated share supports employment at a stated monthly cost, with gradual adjustment. After grants end, employment depends on continuing modelled activity, practice and decay. The starting 8 FTE exceed the initial revenue-supported target; this creates an initial downward adjustment and contributes to the declining zero-funding baseline. This is a model assumption, not a territorial observation.

## Persistence and reproducibility

Local records use a new key, `functional-repertoire:investment-demo:necocli:v1`; no existing application storage is reused or cleared. A canonical context key includes engine version, model ID/version, source, territory, currency and every numerical setting. Incompatible saved records are not compared. The key is a compatibility check, not an authentication mechanism.

`scenarioPacket()` exports the full configuration and a scenario input snapshot. `readScenario()` validates the schema, context and amounts; calculations are recomputed by `runScenario()` rather than trusting supplied results. Bestiario may replace browser storage with its own persistence while preserving these rules. Do not store API credentials in any of these JSON files.

## Acceptance checks

1. Tabs 1–5 retain their data and interactions; the original function counts stay 6/9/9/1.
2. The same allocation and configuration reproduce the reference results to numerical tolerance.
3. Budget validation, zero allocation, partial allocation and delayed effects are correct.
4. No disbursement occurs after month 18; delayed funded effects finish by month 21.
5. Saving/inspecting preserves exact inputs and comparing uses matching assumptions/budgets.
6. Charts use the same scale; net additional and total employment are labelled differently.
7. Urdaibai never silently receives Necoclí's model.
8. No runtime LLM, API or Neo4j connection is required.

The numerical tests verify units, outcomes, round trips, context isolation, source references and the unchanged upstream engine bytes. They establish implementation consistency, not empirical calibration. `upstream.json` records the originating engine revision and file hashes.

## Screenshots and implementation verification

The numerical suite passes eight tests. Browser inspection checked overspending validation, a changed allocation producing changed results, saving and reloading, comparison-budget isolation, zero-budget equality, playback through month 30, empty selection, JSON export and the Urdaibai unconfigured state. The original source graph still displays 6/9/9/1 episodes. The checks are recorded in [INVESTMENT-QA.json](INVESTMENT-QA.json).

### Tab 6: Investment scenarios

![Investment scenarios](screenshots/investment-scenarios.jpg)

### Tab 7: Compare portfolios

![Compare portfolios](screenshots/compare-portfolios.jpg)
