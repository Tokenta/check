# Tokenta Check · API 账单复算

[直接跑一个缓存示例](https://tokenta.toni-adreal-5851.chatgpt.site/check?example=billing&utm_source=github) · [下载离线工具](https://github.com/Tokenta/check/releases/latest/download/Tokenta-Check.html) · [English](../README.md)

同一次请求，为什么可能算出两个价格？这份虚构示例有 10,000 个输入 token，其中 8,000 个命中缓存，另有 500 个输出 token。

| 用量 | 数量 | 每百万 token 价格（美元） | 金额（美元） |
|---|---:|---:|---:|
| 普通输入 | 2,000 | 2.00 | 0.004 |
| 缓存读取 | 8,000 | 0.50 | 0.004 |
| 输出 | 500 | 8.00 | 0.004 |
| 合计 | | | **0.012** |

示例扣款为 0.024 美元，恰好等于全部输入按普通单价计费的结果。可以请服务商确认该次请求是否适用了缓存单价，以及是否有起计金额、额外费用和舍入规则。仅凭差额无法认定多扣款。

## 核对自己的数据

1. 从服务商控制台取出 **同一批调用** 的最终用量和对应账单，去掉密钥、提示词、个人信息和原始回复。也可在网页版直接手填用量。
2. 在网页工具中粘贴脱敏记录。下载版用浏览器打开 HTML 即可，无需联网。命令行版需要 Node.js 20 或更新版本。
3. 根据实际合同填写普通输入、缓存读写和输出的每百万 token 美元单价，按整批调用的金额对账。明确免费才填 0，未知价格应向服务商确认。
4. 对比逐项估算和扣款。换模型、阶梯价、不同缓存时长、工具调用、多模态和额外费用需要分开核对。

```sh
node check.mjs --example
node check.mjs examples/cache.json --input 2 --read 0.5 --output 8 --billed 0.024 --json
```

支持 Chat Completions、Responses、Anthropic Messages 和 Gemini 文本用量。可处理单条 JSON、数组或 JSONL，最多 200 条且合计不超过 1 MiB。批量记录须有相同模型名和格式。Anthropic 的普通输入、缓存读写分别计数，其他三种格式通常已将缓存读取计入总输入。工具会按格式拆分。

离线 HTML 和命令行不发起网络请求。网页的分析也在本地完成，默认只汇总无身份标识的动作次数，可以在隐私设置关闭。若自愿使用联系表单，将单独提交联系信息。

## 有一笔账想请人复核

Tokenta 提供 **49 美元单次 API 复核报告**，范围为一个接口、一个模型、一个双方约定的时间段。包含逐项对照、证据缺口、可复测的步骤及工单草稿。[查看样本](https://tokenta.toni-adreal-5851.chatgpt.site/sample?utm_source=github) 或 [登记需求](https://tokenta.toni-adreal-5851.chatgpt.site/review?utm_source=github)。

请先发简短问题给 [team@tokenta.space](mailto:team@tokenta.space)，确认范围和时间后再开账单。请勿传密钥或原始日志，也请勿在公开的 Issue 中贴真实账单。
