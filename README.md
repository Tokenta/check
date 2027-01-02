# Tokenta Check

**Is your AI dashboard counting the same request twice?** [Check for overlapping framework and SDK costs](https://tokenta.github.io/check/trace-cost/). Compare up to 500 redacted rows with a provider usage charge. The calculation runs locally.

[Open Tokenta Terminal](https://terminal.tokenta.space/terminal/reconcile?src=github) · [Read the six-page bill example](https://tokenta.space/media/Tokenta-API-Bill.pdf) · [Request a written review](https://tokenta.space/review?src=github)

**DeepSeek Flash billing.** [Check a fictional two-line bill](https://tokenta.github.io/check/guide/#deepseek) with different peak and off-peak prices. [Open the example directly](https://tokenta.github.io/check/reconcile/#deepseek) or [download the CSV](docs/guide/deepseek-example.csv). Verify your own rate card for the period.

[![Tokenta Terminal, a silver marble mark on a charcoal background](docs/cover.jpg)](https://terminal.tokenta.space/check?example=billing&src=github)

[Open the free reconciliation worksheet](https://tokenta.github.io/check/reconcile/) for up to 200 redacted CSV, JSON or JSONL records. It works in a single file and keeps your inputs in your browser. [Download the offline worksheet](https://github.com/Tokenta/check/releases/download/v2.3.0/Tokenta-Reconcile.html).

**Did the cache discount show up on your bill?** [Check a monthly input line](https://tokenta.github.io/check/cache-bill/) in your browser. The example shows how a $620 charge compares with a $480 estimate, what share of reads would fit, and which question to ask. Save [the HTML file](docs/cache-bill/index.html) to run it offline. No inputs leave your device.

**Should 8,000 cache reads get a discount?** Run the same 10,000-token request with two rates. Then check your own bill locally.

[Interactive example](https://tokenta.github.io/check/#example) · [Open the offline calculator](https://tokenta.github.io/check/Tokenta-Check.html) · [Download HTML](https://github.com/Tokenta/check/releases/latest/download/Tokenta-Check.html) · [Terminal](https://terminal.tokenta.space/terminal?src=github)

## Why did the bill go up?

[Download the three offline tools and sample bills](https://github.com/Tokenta/check/releases/download/v2.3.0/Tokenta-Starter.zip) · [Watch the 22-second demo](https://tokenta.space/?src=github)

[Match two CSV or TSV exports by model](https://tokenta.github.io/check/Tokenta-Compare.html). [Save the single HTML file](https://github.com/Tokenta/check/releases/download/v2.3.0/Tokenta-Compare.html) to work offline. Select the two relevant columns in each file. Confirm missing and repeated labels before aggregating. Export the comparison to CSV or print a copy. Model labels and dollar values stay in the tab.

[Compare two billing periods](<https://tokenta.space/spend-change?view=models&src=github>) in the free web tool. Paste model names and two USD totals per model. In the example, a $680 increase and an $80 decrease explain a $600 rise. [Compare itemized bills](<https://tokenta.space/spend-change?view=lines&src=github>) to separate rate and usage changes from the remaining difference. The comparison runs locally in your browser.

## Use the calculator

Save `Tokenta-Check.html`, open it in a recent browser and choose **Load example**. Input, rates and calculation stay in the page. The single file includes all calculator code and works offline. No extension, login, API key or package installation is required.

For a private check, remove credentials, account and request IDs, prompts and replies before use. Keep only usage, public model labels and the correct price for the same billing period. Enter rates in USD per million tokens. Leave a charge blank if you don't have it. Enter 0 for a known zero.

## Check cache reads and writes together

[Download the test record and see the four components](https://tokenta.github.io/check/guide/#cache-reads-and-writes). Run this command in the repository. The expected total is $0.016 at illustrative rates. The file contains fictional counts.

```sh
node check.mjs docs/guide/read-write.json --input 2 --read 0.50 --write 6 --output 8 --billed 0.016 --json
```

## Worked example

| Text tokens | Count | USD per million | Cost |
| --- | ---: | ---: | ---: |
| Regular input | 2,000 | $2.00 | $0.004 |
| Cache reads | 8,000 | $0.50 | $0.004 |
| Output | 500 | $8.00 | $0.004 |
| **Total** | **10,500** | | **$0.012** |

At the full input rate this example costs $0.024. The difference of $0.012 is the amount to ask about. A discount can depend on eligibility, the provider's billing policy or the service tier. These fictional rates and amounts illustrate the arithmetic.

A $0.012 difference per call would add up to $12 at 1,000 identical calls. [Change the call count in Terminal](https://terminal.tokenta.space/check?example=billing&view=volume&src=github) to test the scale. Check the actual billing period and cache rules before drawing any conclusion about a charge.

[Run the numbers in Terminal](https://terminal.tokenta.space/check?example=billing&src=github) · [Try a three-model reconciliation](https://terminal.tokenta.space/terminal/reconcile?src=github) · [Read the method](https://tokenta.space/method?src=github)

## Command line

Use Node.js 20 or later. One file, no dependencies.

```sh
node check.mjs --example
node check.mjs examples/cache.json --input 2 --read 0.50 --output 8 --billed 0.024 --json
```

For your own file use `usage.json` or `usage.jsonl`. Set `--write` for cache writes. A mismatch is reported as billed minus estimate. Output excludes model names, prompts, request identifiers and reply text. Review amounts and counts before sharing.

## Reproduce a cache pricing question

For a bill of $0.018, which whole-token mix of regular and discounted reads would reproduce it? Keep the reported counts intact and try this command.

```sh
node check.mjs --example --billed 0.018
```

With the example rates, pricing 4,000 of 8,000 reads at the cache rate would give $0.018. This is a hypothesis. The provider must confirm the actual applied rate. The JSON export keeps the reported counts and estimate separate from `cacheScenario`. A non-integer solution reports its two neighbors. If the total is beyond both endpoints, look for fees or differences in the pricing period.

For a planned workload, the [prompt cache calculator](https://tokenta.space/cache-pricing?src=github) shows the first read count that pays for the write premium and storage costs.

### Cache writes on compatible gateways

A record can report `cache_creation_tokens` or `cache_write_tokens` in `input_tokens_details` or `prompt_tokens_details`. For these two inclusive formats, writes are part of the input total. Check your provider's convention before using it. When both fields agree, count them once. A conflicting or unknown cache breakdown stops the estimate.

```sh
node check.mjs examples/cache-writes.json --input 2 --write 6 --output 8 --billed 0.034
```

Here 7,500 regular tokens cost $0.015, 2,500 writes cost $0.015 and 500 output tokens cost $0.004. Together they match $0.034. Counting every input at the regular rate would miss $0.010. This fixture is fictional and uses illustrative prices.

## Input formats

| Usage format | Accounting |
| --- | --- |
| Chat and Responses | Cached reads are part of input. Subtract reads and any identified write tokens before multiplying by the regular rate. |
| Anthropic | The standard input count excludes separate reads and cache creation. Price each once. |
| Gemini | The prompt includes cached content. Add any separately reported thinking tokens to candidate output for this text-only estimate. |
| DeepSeek | Compare hits and misses with prompt usage. Inconsistent counts stop calculation. |

The offline edition accepts a single JSON object, a JSON array or JSONL, with a maximum of 200 records and 1 MiB. Use final counts from one model and one format per file. A batch requires matching explicit model labels. Rates support six decimal places and charges support twelve. Integer arithmetic is used until display. Unreported cache categories are estimated at zero. Verify missing fields at the source.

Split durations, special tiers, server tools, multimedia, streaming fragments, taxes, minimum charges, credits, retries and routing fees need separate review. A returned label cannot prove which upstream model ran. The browser-based [Terminal](https://terminal.tokenta.space/terminal?src=github) also handles multi-model bills, price references and a local report assistant.

### Provider documentation

[OpenAI prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching) · [Anthropic prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) · [Gemini usage](https://ai.google.dev/api/generate-content) · [DeepSeek cache fields](https://api-docs.deepseek.com/guides/kv_cache)

## Verify or rebuild

```sh
node --test tests/prices.test.mjs
node build.mjs
```

The builder combines `check.mjs`, `src/sheet.html` and `docs/logo.svg` into the two identical HTML files.

[Watch the 22-second film with captions](https://tokenta.github.io/check/#film) · [Download English captions](docs/en.vtt)

For a bug, include a minimal fictional example, expected result and browser or Node version. Keep real logs and billing records out of public issues.


## Do you need a written review?

If the question is about eligibility for one discount, start with the free worksheet. If finance needs a written calculation, [preview the $49 one-model report](https://github.com/Tokenta/check/releases/download/v2.3.0/Tokenta-Sample.pdf) or [see the $149 three-model example](https://github.com/Tokenta/check/releases/download/v2.3.0/Tokenta-Batch-Sample.pdf). We agree on the records, total and delivery date by email before invoicing. [Check how billing works](https://tokenta.github.io/check/guide/#invoice).

## Reading an invoice

[Follow three model lines from usage to charges](https://tokenta.github.io/check/guide/). The guide includes an annotated example, a printable evidence checklist, and the [written review and refund policy](https://tokenta.github.io/check/guide/#terms). The calculator and its exports stay free.
