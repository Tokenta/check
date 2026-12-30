# Tokenta Check

**Did your cached tokens get the cached rate?** Compare the text token usage in an API response with your rate card and the charge on your bill.

[**Watch the 40-second demo**](https://tokenta.github.io/check/?utm_source=github#watch) · [Try the 8,000-token example](https://tokenta.toni-adreal-5851.chatgpt.site/check?example=billing&utm_source=github) · [Download the offline calculator](https://github.com/Tokenta/check/releases/latest/download/Tokenta-Check.html) · [中文说明](docs/zh.md)

[![Tokenta Check. Compare API charges in your browser.](docs/cover.jpg)](https://tokenta.toni-adreal-5851.chatgpt.site/?utm_source=github)

## Run it where your data lives

| Edition | How to start | What it does |
| --- | --- | --- |
| [Web](https://tokenta.toni-adreal-5851.chatgpt.site/check?utm_source=github) | Open in a browser | Recalculate charges, compare model labels, flag suspicious replies with on-device classifiers, draft a support question |
| [Offline HTML](https://github.com/Tokenta/check/releases/latest/download/Tokenta-Check.html) | Save the file, then open it locally | Recalculate charges, print a breakdown, save a JSON summary |
| [CLI](check.mjs) | Download one file and use Node.js 20+ | Recalculate charges in a terminal or local script, with optional JSON output |

The **offline and CLI editions** make no network requests. They have no runtime dependencies. The web checker works without an account and processes response data in the browser. It counts aggregate actions unless disabled in privacy settings. The optional contact form submits your contact details separately.

Use redacted text usage. Keep credentials, raw prompts, personal information and support logs out of the input and out of GitHub issues.

## Reproduce the comparison

```sh
git clone https://github.com/Tokenta/check.git
cd check
node check.mjs --example
node check.mjs examples/cache.json --input 2 --read 0.50 --output 8 --billed 0.024 --json
```

The [example](examples/cache.json) is fictional. A single call has 10,000 input tokens, including 8,000 cache reads, and 500 output tokens.

| Line | Tokens | Example USD / million | USD |
| --- | ---: | ---: | ---: |
| Uncached input | 2,000 | 2.00 | 0.004 |
| Cache reads | 8,000 | 0.50 | 0.004 |
| Output | 500 | 8.00 | 0.004 |
| **Estimated total** | | | **0.012** |

The example charge is **$0.024**, exactly the amount you would get if all input used the regular rate. A useful support question is *“Did the cached rate apply to this request?”* Check the contract, time window, rounding, minimum fees and any markups. The difference alone cannot establish an incorrect charge.

Compare with the [expected JSON](examples/result.json). Omit `--billed` for a standalone estimate. Supply `--write` if cache writes have a separate price. A zero rate is explicit. A blank rate stays unknown.

## Supported records

- Chat Completions, Responses, Anthropic Messages and Gemini text usage, including their standalone usage objects.
- One response, a JSON array, or one JSON object per line. Up to 200 records and 1 MiB. For a batch, use the same model label, format, pricing tier and time window.
- Rates in USD per million tokens with up to 6 decimal places. A bill in USD with up to 12 decimal places. Integer arithmetic avoids floating point rounding in the comparison.
- Inclusive cached input is deducted once for Chat, Responses and Gemini. Anthropic cache reads and writes are separate from its ordinary input count. Gemini thought tokens are included in the output total.
- Use final counts. Remove non-text charges and split mixed cache durations or pricing tiers before checking. Always confirm which charges your provider includes. This calculator cannot authenticate a model or reconstruct an invoice from text counts alone.

[OpenAI usage](https://platform.openai.com/docs/api-reference/chat/object) · [Anthropic caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) · [Gemini usage](https://ai.google.dev/api/generate-content#UsageMetadata)

## Verify the files

```sh
node --test
node build.mjs
```

The build joins the local calculator in `check.mjs`, the Tokenta logo and the offline sheet. The download needs no web server. CLI input errors exit with code 2. A nonzero difference still returns a successful calculation.

## Need a written review?

Tokenta offers a **one-time $49 USD API review** for one endpoint, one model and an agreed time window. You get an itemized comparison, evidence gaps, a repeatable check and a provider support draft. [Read a sample](https://tokenta.toni-adreal-5851.chatgpt.site/sample?utm_source=github) or [request a review](https://tokenta.toni-adreal-5851.chatgpt.site/review?utm_source=github).

Email [team@tokenta.space](mailto:team@tokenta.space) with a brief question. We agree on scope and timing before invoicing. Keep keys and raw logs out of the email.
