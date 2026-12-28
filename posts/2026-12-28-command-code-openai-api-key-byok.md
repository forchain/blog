# 在 Command Code 中配置 OpenAI API Key（以 `gpt-6.3-astra` 为例）

本文是一篇可直接复制执行的 **Command Code** BYOK（Bring Your Own Key）配置教程。按照本文步骤，你可以在**不消耗 Command Code 周额度**的前提下，直接使用自己的 OpenAI API Key 调用 **`gpt-6.3-astra`**。

> **安全提示**：本文中的所有 API Key 均为占位符（`sk-proj-xxxxxxxxxxxxxxxxxxxx`）。请勿将真实密钥提交到 Git 仓库或公开文档中。

---

## 前置条件

1. 已安装 Command Code CLI（本文实测版本：`v1.100.3`）：
   ```bash
   which command-code cmd
   command-code --version
   ```
   预期输出示例：
   ```text
   1.100.3
   ```
2. 已拥有一个可用的 OpenAI API Key（格式如 `sk-proj-...`），且该账号有 `gpt-6.3-astra` 的调用权限。
3. 使用的是 macOS / Linux（本文以 `zsh` 为例，配置文件为 `~/.zshrc`；若使用 `bash`，请改为 `~/.bashrc`）。

---

## 第一步：配置环境变量 `OPENAI_API_KEY`

Command Code 的 `providers.json` **出于安全考虑会拒绝直接粘贴的明文 API Key**，必须通过环境变量引用。

将你的 OpenAI API Key 写入 `~/.zshrc`（将占位符替换为真实密钥）：

```bash
echo 'export OPENAI_API_KEY="sk-proj-xxxxxxxxxxxxxxxxxxxx"' >> ~/.zshrc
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

写入自定义 BYOK Provider 配置。**关键配置说明**：

- `openai-api`：自定义的 provider ID，用于区分内置的 `openai`（ChatGPT/Codex OAuth 登录）。
- `"api": "openai-responses"`：**关键！** 让 `gpt-6.3-astra` 走 OpenAI 的 `/v1/responses` 接口，避免携带 function tools 时在 `/v1/chat/completions` 上报 `400`。
- `"apiKey": "$OPENAI_API_KEY"`：引用第一步配置的环境变量。

直接执行以下命令创建文件并收紧权限：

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

仅配置 `providers.json` 不会自动切换默认模型，还需要显式修改用户级配置，并关闭会请求 Command Code 服务端的 `taste-learning`：

```bash
command-code config set --scope user model openai-api/gpt-6.3-astra
command-code config set --scope user taste-learning false
```

确认配置已写入：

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

## 第四步：验收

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

本文实测返回：

- HTTP 状态码：`HTTP 200`
- `model`：`"gpt-6.3-astra"`
- `status`：`"completed"`
- 输出文本：`"HELLO_FROM_GPT_6_3_ASTRA"`
- Token 消耗：`total_tokens: 36`

### 4.3 启动 Command Code 交互式验收

在已加载 `OPENAI_API_KEY` 的终端中启动：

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

此时输入 `hello` 即可正常对话，请求将直连 `https://api.openai.com/v1/responses`。

---

## 常见问题 FAQ

### Q1：为什么不用 `cmd login openai`？
`cmd login openai` 会安装 `@byokkit/cmd-provider-openai`（`v0.1.5`），它用于 **ChatGPT / Codex 账号 OAuth 登录**，而不是用于配置 `sk-proj-...` 形式的 OpenAI API Key。

### Q2：报错 `400 Invalid_request_error On this model, function tools conflict with the default 'reasoning_effort' in Chat Completions`
原因：`~/.commandcode/providers.json` 中如果省略 `"api"` 字段，默认使用 `openai-completions`（`/v1/chat/completions`）。
解决：在 `provider.openai-api` 或 `models["gpt-6.3-astra"]` 中显式设置 `"api": "openai-responses"`（详见第二步完整配置）。

### Q3：报错 `POST /v1/generate → 429 error: You've reached your weekly usage limit`
原因：默认模型仍是 Command Code 托管模型，或 `taste-learning` 仍处于开启状态，导致继续请求 Command Code 服务端。
解决：执行第三步的两条 `command-code config set --scope user ...` 命令，将默认模型切为 `openai-api/gpt-6.3-astra` 并关闭 `taste-learning`。

### Q4：headless 模式 `command-code -p "..."` 报错 `Not authenticated. Please run "cmd login" first.`
在 `v1.100.3` 中，`-p`（非交互模式）即使加上 `--local-only` 或 `CMD_LOCAL_ONLY=1`，在未登录 Command Code 账号时仍会先做账号鉴权检查。需要无账号使用 BYOK 时，请使用交互式启动并按 `Ctrl+O` 跳过登录。

### Q5：`config set` 报错 `config set requires --scope user or project`
`command-code config set` 必须显式指定作用域，使用 `--scope user` 即可对全局所有项目生效。

### Q6：为什么要关闭 `taste-learning`？
`taste-learning`（代码风格学习）在每轮对话后会额外向 Command Code 服务端的 `POST /v1/generate` 发送请求，**不会走你配置的 BYOK Provider（OpenAI API Key）**。如果你是无账号使用 BYOK，或者 Command Code 账号的周额度已耗尽，保持开启就会每轮都弹出 `taste learning failed: 429` 警告。关闭后（`command-code config set --scope user taste-learning false`）即可完全避免该报错和额外请求。
