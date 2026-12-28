---
description: 每个月有 500 美元的 API 额度，跑长任务却还得盯着 Agent。换到 Command Code，明明用了自己的 Key，怎么又碰上了周额度限制？
---

# Agent 跑长任务老是半路停下来，我试着给 Command Code 接上 OpenAI API

一匹老码 · 2026-12-28

用第三方 Agent 接 OpenAI 的 API，我最头疼的一件事就是你明明已经把任务交代得很清楚了，它做着做着，碰到一个很小的问题，就停下来等你。

我后来甚至会提前跟它交代，遇到什么问题可以怎么解决，反复敲打它，一定要把这个任务做完。结果它还是会在一些我觉得完全没有必要停下来的地方停下来。

那我交代给它一个长任务，怎么知道它这会儿是在干活，还是早就停在那里等我了？我还得时不时回去看一眼。

## 为什么我非得用 OpenAI 的 API？

我当时订的是 OpenAI 每月 500 美元的套餐，每个月还送 500 美元的 API 额度。偏偏我当时这笔额度没法直接在 Codex 里用，想把它用起来，就得找个第三方 Agent。

市面上主流的方案我基本上都试了一遍。就我自己的使用体验来说，接上 OpenAI 的 API 以后，最影响我的就是前面说的这个问题。模型明明有能力把事情做完，我却得一直盯着它。

这时候我想起了之前用过的 Command Code。

我之前用的是它自带的模型，拿它做长文本任务，最让我省心的一点，就是碰到问题它会尽可能自己想办法解决。真遇到风险比较高的操作，或者确实缺权限了，它才停下来找我。

**那我能不能把自己的 OpenAI API Key 配到 Command Code 里，拿它来跑长任务？**

我本来以为，填个 Key，选一下模型，这事就完了。

## 一个 Key，怎么折腾出这么多问题？

Command Code 相对小众，网上能找到的文章不多。我照着其中几篇去做，都没能从头走通。到底是版本变了，还是有些细节写的时候漏掉了，我也说不准。

后来我干脆让 Agent 从头去试。举个例子，明明已经换成了自己的 OpenAI Key，怎么还会收到 Command Code 的周额度用完了的提示？最后才发现，除了正常对话，另有一个学习代码风格的功能也会发请求。

下面就按最后跑通的顺序来写。你如果也有一笔 OpenAI API 额度，想在 Command Code 里用自己的 Key（BYOK），可以跟着做。至于换了模型以后，长任务能不能像我之前用它自带的模型时那么省心，还得拿具体任务来试。

> **安全提示**：本文中的所有 API Key 均为占位符（`sk-proj-xxxxxxxxxxxxxxxxxxxx`）。请勿将真实密钥提交到 Git 仓库或公开文档中。

---

## 先对一下环境

1. 已安装 Command Code CLI（当时用的版本：`v1.100.3`）：
   ```bash
   which command-code cmd
   command-code --version
   ```
   预期输出示例：
   ```text
   1.100.3
   ```
2. 已拥有一个可用的 OpenAI API Key（格式如 `sk-proj-...`），且该账号有 `gpt-6.3-astra` 的调用权限。
3. 使用的是 macOS / Linux（下面以 `zsh` 为例，配置文件为 `~/.zshrc`；若使用 `bash`，请改为 `~/.bashrc`）。

---

## 第一步：配置环境变量 `OPENAI_API_KEY`

Command Code 的 `providers.json` **出于安全考虑会拒绝直接粘贴的明文 API Key**，必须通过环境变量引用。

用编辑器打开 `~/.zshrc`，把下面这行里的占位符换成自己的 Key。这个文件会以明文保存 Key，别把它同步到公开仓库。

```bash
export OPENAI_API_KEY="sk-proj-xxxxxxxxxxxxxxxxxxxx"
```

保存后回到终端，让配置生效：

```bash
source ~/.zshrc
```

确认环境变量已生效（不打印密钥明文）：

```bash
[ -n "$OPENAI_API_KEY" ] && echo "OPENAI_API_KEY is set" || echo "OPENAI_API_KEY is NOT set"
```

预期输出：

```text
OPENAI_API_KEY is set
```

---

## 第二步：创建 `~/.commandcode/providers.json`

这里我最想提醒你的是 `api` 这个字段。漏掉它，按当时的默认配置，请求就走了 Chat Completions。带上工具调用，碰到的是这个报错：

```text
400 Invalid_request_error On this model, function tools conflict with the default 'reasoning_effort' in Chat Completions
```

所以对照下面的配置时，留意这三处：

- `openai-api`：自定义的 provider ID，用于区分内置的 `openai`（ChatGPT/Codex OAuth 登录）。
- `"api": "openai-responses"`：让 `gpt-6.3-astra` 走 OpenAI 的 `/v1/responses` 接口，避免携带 function tools 时在 `/v1/chat/completions` 上报 `400`。
- `"apiKey": "$OPENAI_API_KEY"`：引用第一步配置的环境变量。

下面是当时用的完整配置。**如果已经有 `providers.json`，只把 `openai-api` 这一项合并到原来的 `provider` 里。** 直接执行下面的命令会覆盖整个文件。

```bash
mkdir -p ~/.commandcode
cat << 'EOF' > ~/.commandcode/providers.json
{
  "provider": {
    "openai-api": {
      "name": "OpenAI (API Key)",
      "api": "openai-responses",
      "baseURL": "https://api.openai.com/v1",
      "apiKey": "$OPENAI_API_KEY",
      "models": {
        "gpt-6.3-astra": {
          "name": "GPT-6.3 Astra",
          "api": "openai-responses",
          "contextWindow": 1000000,
          "reasoningEfforts": ["low", "medium", "high"]
        },
        "gpt-6.2-sol": {
          "name": "GPT-6.2 Sol",
          "api": "openai-responses",
          "contextWindow": 1000000
        },
        "gpt-6.1-terra": {
          "name": "GPT-6.1 Terra",
          "api": "openai-responses",
          "contextWindow": 1000000
        },
        "gpt-6-luna": {
          "name": "GPT-6 Luna",
          "api": "openai-responses",
          "contextWindow": 1000000
        }
      }
    }
  }
}
EOF
chmod 600 ~/.commandcode/providers.json
```

---

## 第三步：切换默认模型并关闭 Taste Learning

写好文件，只是多了几个模型可选。要让新会话用上它，还得改默认模型。

那开头说的周额度又是怎么回事？当时看到的提示是：

```text
POST /v1/generate → 429 error: You've reached your weekly usage limit
```

注意这里的路径是 `/v1/generate`。当时这个版本的 `taste-learning` 会在每轮对话后另外请求 Command Code 的服务端。哪怕对话用的是自己的 Key，这个请求也可能报 429。

所以这里有两条命令。第一条选模型，第二条关掉代码风格学习。`--scope user` 会影响当前用户的所有项目。

```bash
command-code config set --scope user model openai-api/gpt-6.3-astra
command-code config set --scope user taste-learning false
```

这次整理文章时，Agent 在临时目录里重新跑了配置命令。第一条命令有一句提示，很容易忽略：

```text
This sets the default model for new sessions. Use /model to change the running session.
```

也就是说，原来的会话要用 `/model` 切换。下面我按新开会话来写。先读回刚才的配置：

```bash
command-code config get model
command-code config get taste-learning
```

预期输出：

```text
openai-api/gpt-6.3-astra
false
```

---

## 第四步：怎么知道接上了？

### 4.1 确认 Command Code 已识别 BYOK 模型

```bash
command-code --list-models | grep -A 8 -i "OpenAI (API Key)"
```

预期输出：

```text
OpenAI (API Key) (byok)

openai-api/gpt-6.3-astra                GPT-6.3 Astra
openai-api/gpt-6.2-sol                  GPT-6.2 Sol
openai-api/gpt-6.1-terra                GPT-6.1 Terra
openai-api/gpt-6-luna                   GPT-6 Luna
```

### 4.2 实测调用 OpenAI `gpt-6.3-astra` 接口

直接调用 `/v1/responses` 接口验证 Key、网络和模型权限是否全部打通：

```bash
source ~/.zshrc
curl -sS -w "\nHTTP %{http_code}\n" https://api.openai.com/v1/responses \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -d '{"model":"gpt-6.3-astra","input":"Reply with exactly: HELLO_FROM_GPT_6_3_ASTRA","max_output_tokens":32}'
```

当时这次直连的实测结果如下：

- HTTP 状态码：`HTTP 200`
- `model`：`"gpt-6.3-astra"`
- `status`：`"completed"`
- 输出文本：`"HELLO_FROM_GPT_6_3_ASTRA"`
- Token 消耗：`total_tokens: 36`

这一步绕过了 Command Code。拿到 `HTTP 200`，只能说明这把 Key 可以直接调通这个模型。接下来还要回到 Command Code 里看。

### 4.3 新开一个 Command Code 会话

当时的启动命令如下。这里只是验证对话，建议在空目录里直接运行 `command-code`，无需照搬放宽权限的参数。

```bash
source ~/.zshrc
command-code --trust --yolo
```

启动后如果未登录 Command Code 账号，按 **`Ctrl+O`** 选择 **“Continuing without a Command Code account”** 即可进入会话。

确认顶部状态栏显示：

```text
# Command Code v1.100.3
# models: openai-api/gpt-6.3-astra · openai-api (byok)
```

确认状态栏里有 `openai-api` 和 `(byok)`，再输入 `hello`，看能不能收到回复。

当时留下来的记录里有上面那次 API 直连的返回值，没有保留这轮对话的完整输出，也没有做周额度的前后对照。所以我没法单凭那次 `HTTP 200` 就跟你保证，Command Code 的周额度一点都没动。

---

## 常见问题 FAQ

### Q1：为什么不用 `cmd login openai`？
`cmd login openai` 会安装 `@byokkit/cmd-provider-openai`（`v0.1.5`），它用于 **ChatGPT / Codex 账号 OAuth 登录**，而不是用于配置 `sk-proj-...` 形式的 OpenAI API Key。

### Q2：headless 模式 `command-code -p "..."` 报错 `Not authenticated. Please run "cmd login" first.`
在 `v1.100.3` 中，`-p`（非交互模式）即使加上 `--local-only` 或 `CMD_LOCAL_ONLY=1`，在未登录 Command Code 账号时仍会先做账号鉴权检查。需要无账号使用 BYOK 时，请使用交互式启动并按 `Ctrl+O` 跳过登录。

### Q3：`config set` 报错 `config set requires --scope user or project`
`command-code config set` 必须显式指定作用域，使用 `--scope user` 即可对全局所有项目生效。

---

**一匹老码** · 我提供了当时选工具的经历和使用感受。Agent 负责探索配置、记录报错和整理文章。这次修订只复核了本地配置和模型列表，没有重新调用 OpenAI API。
