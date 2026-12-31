# Tokenta Check

[![Tokenta Terminal, a silver marble mark on a charcoal background](docs/cover.jpg)](https://tokenta.toni-adreal-5851.chatgpt.site/check?example=billing&src=github)

**Should 8,000 cache reads get a discount?** Run the same 10,000-token request with two rates. Then check your own bill locally.

[Interactive example](https://tokenta.github.io/check/#example) · [Open the offline calculator](https://tokenta.github.io/check/Tokenta-Check.html) · [Download HTML](https://github.com/Tokenta/check/releases/latest/download/Tokenta-Check.html) · [Terminal](https://tokenta.toni-adreal-5851.chatgpt.site/terminal?src=github)

## Use the calculator

Save `Tokenta-Check.html`, open it in a recent browser and choose **Load example**. Input, rates and calculation stay in the page. The single file includes all calculator code and works offline. No extension, login, API key or package installation is required.

For a private check, remove credentials, account and request IDs, prompts and replies before use. Keep only usage, public model labels and the correct price for the same billing period. Enter rates in USD per million tokens. Leave a charge blank if you don't have it. Enter 0 for a known zero.

## Worked example

| Text tokens | Count | USD per million | Cost |
| --- | ---: | ---: | ---: |
| Regular input | 2,000 | $2.00 | $0.004 |
| Cache reads | 8,000 | $0.50 | $0.004 |
| Output | 500 | $8.00 | $0.004 |
| **Total** | **10,500** | | **$0.012** |

At the full input rate this example costs $0.024. The difference of $0.012 is the amount to ask about. A discount can depend on eligibility, the provider's billing policy or the service tier. These fictional rates and amounts illustrate the arithmetic.

[Run the numbers in Terminal](https://tokenta.toni-adreal-5851.chatgpt.site/check?example=billing&src=github) · [Try a three-model reconciliation](https://tokenta.toni-adreal-5851.chatgpt.site/terminal/reconcile?src=github) · [Read the method](https://tokenta.toni-adreal-5851.chatgpt.site/method?src=github)

## Command line

Use Node.js 20 or later. One file, no dependencies.

```sh
node check.mjs --example
node check.mjs examples/cache.json --input 2 --read 0.50 --output 8 --billed 0.024 --json
```

For your own file use `usage.json` or `usage.jsonl`. Set `--write` for cache writes. A mismatch is reported as billed minus estimate. Output excludes model names, prompts, request identifiers and reply text. Review amounts and counts before sharing.

## Input formats

| Usage format | Accounting |
| --- | --- |
| Chat and Responses | Cached reads are part of input. Subtract reads and any identified write tokens before multiplying by the regular rate. |
| Anthropic | The standard input count excludes separate reads and cache creation. Price each once. |
| Gemini | The prompt includes cached content. Add any separately reported thinking tokens to candidate output for this text-only estimate. |
| DeepSeek | Compare hits and misses with prompt usage. Inconsistent counts stop calculation. |

The offline edition accepts a single JSON object, a JSON array or JSONL, with a maximum of 200 records and 1 MiB. Use final counts from one model and one format per file. A batch requires matching explicit model labels. Rates support six decimal places and charges support twelve. Integer arithmetic is used until display. Unreported cache categories are estimated at zero. Verify missing fields at the source.

Split durations, special tiers, server tools, multimedia, streaming fragments, taxes, minimum charges, credits, retries and routing fees need separate review. A returned label cannot prove which upstream model ran. The browser-based [Terminal](https://tokenta.toni-adreal-5851.chatgpt.site/terminal?src=github) also handles multi-model bills, price references and a local report assistant.

### Provider documentation

[OpenAI prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching) · [Anthropic prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) · [Gemini usage](https://ai.google.dev/api/generate-content) · [DeepSeek cache fields](https://api-docs.deepseek.com/guides/kv_cache)

## Verify or rebuild

```sh
node --test tests/prices.test.mjs
node build.mjs
```

The builder combines `check.mjs`, `src/sheet.html` and `docs/logo.svg` into the two identical HTML files.

[Watch the 40-second film with captions](https://tokenta.github.io/check/#film) · [Download English captions](docs/en.vtt)

For a bug, include a minimal fictional example, expected result and browser or Node version. Keep real logs and billing records out of public issues.


## Reading an invoice

[Follow three model lines from usage to charges](https://tokenta.github.io/check/guide/). The guide includes an annotated example, a printable evidence checklist, and the [written review and refund policy](https://tokenta.github.io/check/guide/#terms). The calculator and its exports stay free.
