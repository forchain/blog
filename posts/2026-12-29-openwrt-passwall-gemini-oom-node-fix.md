---
description: 路由器 GL-MT3000 装了 OpenWrt + PassWall，明明规则里已经覆盖了 Gemini，打开却还是提示地区不支持；本机一开 Shadowrocket 就正常。顺着排查还顺手踩到了 512MB 内存路由器的 Xray OOM 大坑。
---

# 路由器开了 PassWall 还是打不开 Gemini，切到分流总节点还直接 OOM 了

一匹老码 · 2026-12-29

家里的 GL-MT3000 刷了 OpenWrt，也装了 PassWall。按理说 `google.com` 都在 GFW 列表里，Gemini 应该能直接走代理。

结果实际情况很尴尬：只靠路由器 PassWall，打开 Gemini 页面一直提示地区不支持：

![只走路由器 PassWall 时打开 Gemini 提示地区不支持](../assets/openwrt-passwall-gemini-unsupported.png)

但只要我在 Mac 上把 Shadowrocket 打开，切到同一个机场里的 `VLESS-ws-gia.example.com` 节点，刷新一下就进了：

![本机开启 Shadowrocket 后使用直连 US 节点（域名已遮罩）](../assets/openwrt-passwall-gemini-shadowrocket.png)

我本来以为是规则漏了 Gemini 的域名，补一条分流规则就能解决。让 Agent 上路由器顺着日志和内存一路查下来，才发现真正的问题比想象中有意思得多。

**一句话目标**：不依赖本机 Shadowrocket，让局域网设备只靠路由器 PassWall 就能稳定打开 `https://gemini.google.com/app`。

> **安全提示**：本文所有截图均为真实抓取，仅对节点域名、Gemini 侧边栏的个人会话标题和账户区域做了局部高斯模糊遮罩；正文中节点域名与公网出口 IP 均已替换为示例占位符，节点 `uuid` 与 `ws_path` 等凭据未写入仓库。

---

## 环境与前提

排查前确认路由器能 SSH 免密登录：

```bash
ssh root@192.168.8.1 'cat /etc/openwrt_release; free -m'
```

实际输出：

```text
DISTRIB_ID='OpenWrt'
DISTRIB_RELEASE='21.02-SNAPSHOT'
DISTRIB_REVISION='r15812+934-46b6ee7ffc'
DISTRIB_TARGET='mediatek/mt7981'
DISTRIB_ARCH='aarch64_cortex-a53'
DISTRIB_DESCRIPTION='Openwrt like iStoreOS Style by wukongdaily'
DISTRIB_TAINTS='busybox override'
              total        used        free      shared  buff/cache   available
Mem:         491320      355396       28084       11044      107840      108496
Swap:             0           0           0
```

关键信息：

- 设备：GL-MT3000，总内存 **480 MiB**，**没有 Swap**。
- PassWall 模式：使用 `gfwlist` + `proxy_host` + `chnlist`（`TCP/UDP 默认代理模式` 设为 `不代理`）。
- 本机对比：Mac 上的 Shadowrocket 正在运行 `VLESS-ws-gia.example.com`（出口 `203.0.113.10`，US）。

---

## 排查过程：先排除“规则漏掉了”

### 1. 检查 PassWall 当前主节点和模式

先在 LuCI 的 **服务 → PassWall → 基本设置** 看一眼：

![修复前 PassWall 主节点指向 CF 中转节点（域名已遮罩）](../assets/openwrt-passwall-gemini-before.png)

再看 **模式** 标签页：

![PassWall 模式设置：GFW 列表与代理列表启用，默认不代理](../assets/openwrt-passwall-gemini-mode.png)

用 SSH 读配置更直观：

```bash
ssh root@192.168.8.1 'uci show passwall.@global[0] | grep -E "enabled|node=|tcp_proxy_mode|udp_proxy_mode|chn_list|dns_mode|remote_dns"'
```

输出：

```text
passwall.cfg0d3fd6.remote_dns='1.1.1.1'
passwall.cfg0d3fd6.chn_list='direct'
passwall.cfg0d3fd6.tcp_proxy_mode='disable'
passwall.cfg0d3fd6.udp_proxy_mode='disable'
passwall.cfg0d3fd6.dns_mode='xray'
passwall.cfg0d3fd6.node='29ttfHTf'
passwall.cfg0d3fd6.enabled='1'
```

这里马上发现一个差异：

- **PassWall 实际在跑的主节点**是 `29ttfHTf`（`233boy-ws-us.example.org`，域名套了 Cloudflare，出口 IP `198.51.100.20`）。
- **Shadowrocket 实际在跑的节点**是 `VLESS-ws-gia.example.com`（直连 `203.0.113.10`）。

### 2. 验证 Gemini 相关域名有没有命中 ipset

在路由器上直接查 DNS 和 `ipset`：

```bash
ssh root@192.168.8.1 '
for d in gemini.google.com bard.google.com aistudio.google.com generativelanguage.googleapis.com ogs.google.com waa-pa.clients6.google.com www.gstatic.com accounts.google.com; do
  ip=$(nslookup "$d" 127.0.0.1 2>/dev/null | awk "/^Address 1:/{print \$3; exit}")
  gfw=$(ipset test psw_gfw "$ip" >/dev/null 2>&1 && echo YES || echo NO)
  blk=$(ipset test psw_black "$ip" >/dev/null 2>&1 && echo YES || echo NO)
  chn=$(ipset test psw_chn "$ip" >/dev/null 2>&1 && echo YES || echo NO)
  echo "$d -> $ip (gfw=$gfw black=$blk chn=$chn)"
done'
```

结果**全部命中**了 `psw_gfw` 或 `psw_black`，且没有误入 `psw_chn`：

- `gemini.google.com`：`gfw=YES black=YES chn=NO`
- `bard.google.com`：`gfw=YES black=YES chn=NO`
- `aistudio.google.com`：`gfw=YES black=NO chn=NO`
- `generativelanguage.googleapis.com`：`gfw=NO black=YES chn=NO`
- `ogs.google.com` / `waa-pa.clients6.google.com` / `accounts.google.com`：`gfw=YES`
- `www.gstatic.com`：`black=YES`

### 3. 关闭 Shadowrocket 复现浏览器行为

停掉本机 Shadowrocket（`scutil --nc stop "Shadowrocket"`），用独立浏览器打开 `https://gemini.google.com/app`：

```text
PageNavigationTimeoutError: page.goto timed out after 15000ms waiting for domcontentloaded;
navigation committed at "https://gemini.google.com/app" with document.readyState="loading".
```

在路由器上直接经 `233boy-ws-us.example.org` 的本地 Socks 端口（`127.0.0.1:1070`）测速，确认它的出口虽然也是 US（`198.51.100.20`，`AS25820 IT7 Networks Inc`），但经由 Cloudflare 中转，访问 Google 明显偏慢：

```text
https://www.google.com/generate_204 -> HTTP=204 TIME=1.906126s
https://gemini.google.com/ -> HTTP=200 TIME=3.040529s
```

---

## 踩坑实录：切到“分流总节点”直接 OOM

看配置时我注意到路由器里本来就配好了一个分流总节点 `myshunt`（里面 `OpenAI` 规则用的 `geosite:category-ai-!cn`，已经包含 `gemini.google.com`、`aistudio.google.com`、`bard.google.com`，并且指向 `233boy-ws-gia.example.com`）。

我顺手先试着把 PassWall 主节点切到 `myshunt` 并重启：

```bash
ssh root@192.168.8.1 'uci set passwall.@global[0].node=myshunt && uci commit passwall && /etc/init.d/passwall restart'
```

结果日志显示 `运行完成！`，但 `curl -4 https://www.google.com/generate_204` 直接不通。查进程发现 **`xray` 根本不在了**。

看 `dmesg` 立马真相大白：

```bash
ssh root@192.168.8.1 'dmesg | grep -iE "oom|killed process|xray" | tail -n 10'
```

```text
[100318.196288] dnsmasq invoked oom-killer: gfp_mask=0x100cca(GFP_HIGHUSER_MOVABLE), order=0, oom_score_adj=0
[100318.978273] [  18960]     0 18960   356126    32149   389120        0             0 xray
[100318.994727] oom-kill:constraint=CONSTRAINT_NONE,nodemask=(null),cpuset=/,mems_allowed=0,global_oom,task_memcg=/,task=xray,pid=18960,uid=0
[100319.007200] Out of memory: Killed process 18960 (xray) total-vm:1424504kB, anon-rss:127464kB, file-rss:788kB, shmem-rss:0kB, UID:0 pgtables:380kB oom_score_adj:0
```

原因很清楚：

- GL-MT3000 只有 **480 MiB 内存且无 Swap**。
- 路由器上同时跑着 `tailscaled`（约 **88.7 MB**）、`nginx` ×3（约 **78.5 MB**）、`dnsmasq_default`（约 **27.8 MB**）等服务。
- `myshunt` 启动时会把 `geosite.dat`（10.5 MB）和 `geoip.dat`（16.3 MB）加载进 Xray 内存，把 `xray` 的常驻内存推到了 **127.5 MB RSS**，直接被内核 OOM-Killer 干掉。

---

## 最终修复方案（低内存 + 稳定直连）

与其硬上 `myshunt` 把路由器内存挤爆，不如让 **dnsmasq 继续负责域名分流**（`gfwlist` + `proxy_host` + `chnlist`），只把 PassWall 的主节点直接切换到和 Shadowrocket 一致的 **`233boy-ws-gia.example.com`（`mhSgzKH0`）**。

### 1. 切换主节点并重启 PassWall

```bash
ssh root@192.168.8.1 'uci set passwall.@global[0].node=mhSgzKH0 && uci commit passwall && /etc/init.d/passwall restart'
```

也可以在 LuCI 的 **服务 → PassWall → 基本设置 → 主要 → 代理节点** 中直接选择 `Xray VLESS：[233boy-ws-gia.example.com]` 并保存应用：

![修复后 PassWall 主节点已切换为直连 US 节点（域名已遮罩）](../assets/openwrt-passwall-gemini-after.png)

### 2. 检查 Xray 内存占用与出口

```bash
ssh root@192.168.8.1 '
for pid in $(pidof xray); do grep -E "^(Name|VmRSS|VmSize):" /proc/$pid/status; done
free -m
curl -s --socks5-hostname 127.0.0.1:1070 --max-time 8 https://www.cloudflare.com/cdn-cgi/trace | grep -E "ip=|loc=|colo="
curl -s --socks5-hostname 127.0.0.1:1070 --max-time 8 https://www.google.com/generate_204 -w "G204=%{http_code} TIME=%{time_total}s\n"
'
```

实际输出：

```text
Name:	xray
VmSize:	 1293040 kB
VmRSS:	   25504 kB
              total        used        free      shared  buff/cache   available
Mem:         491320      366060       33700       11036       91560       97800
Swap:             0           0           0
ip=203.0.113.10
colo=LAX
loc=US
G204=204 TIME=0.944872s
```

对比一下效果：

| 方案 | Xray 常驻内存 (VmRSS) | `generate_204` 耗时 | 状态 |
| --- | --- | --- | --- |
| 原节点 `233boy-ws-us.example.org` | — | `1.91s` | 经 CF 中转，浏览器访问 Gemini 超时/不支持 |
| 分流总节点 `myshunt`（无 Swap） | **`127.5 MB`** | 不通 | 触发 OOM-Killer 被杀 |
| 直连节点 `233boy-ws-gia.example.com` | **`25.5 MB`**（省 5 倍） | **`0.94s`** | 稳定运行，剩余可用内存 ~98 MB |
| **分流总节点 `myshunt`（外接 SSD 1GB Swap）** | **峰值 `225.7 MB` / 稳态 `119.6 MB`** | **`1.70s`（热态）** | **无 OOM，完整分流 + Gemini App 正常** |

---

## 端到端验证（完全关闭 Shadowrocket）

在 Mac 上直接关闭 Shadowrocket：

```bash
scutil --nc stop "Shadowrocket"
```

然后在独立浏览器打开 `https://gemini.google.com/app`，几秒内直接进入完整对话界面（个人会话列表与账户名已做局部高斯模糊遮罩）：

![关闭 Shadowrocket 后纯走 PassWall 打开 Gemini 成功](../assets/openwrt-passwall-gemini-fixed.png)

看到 `Where should we start?`、模型切换 `Auto` 以及 `Chat` / `Task` 选项，确认**不依赖本机代理，纯走路由器 PassWall 已经跑通**。

---

## 进阶：外接 SSD 配 1GB Swap，救活 `myshunt` 分流总节点

如果不想只用单节点，而是想真正把 `myshunt`（按 `geosite` 分流 AI / YouTube / Crypto / Direct）跑起来，这台 GL-MT3000 刚好外接了一块 SSD（`/dev/sda2` 挂载在 `/mnt/data_sda2`，ext4，剩余约 31.2 GB）。直接给它加一个 1GB 持久化 Swap：

### 1. 创建并启用 Swapfile

```bash
ssh root@192.168.8.1 '
dd if=/dev/zero of=/mnt/data_sda2/swapfile bs=1M count=1024
chmod 600 /mnt/data_sda2/swapfile
mkswap /mnt/data_sda2/swapfile
swapon /mnt/data_sda2/swapfile
uci add fstab swap
uci set fstab.@swap[-1].device="/mnt/data_sda2/swapfile"
uci set fstab.@swap[-1].enabled="1"
uci commit fstab
cat /proc/swaps
free -m
'
```

实际输出（写入耗时约 55s）：

```text
Setting up swapspace version 1, size = 1024 MiB (1073737728 bytes)
Filename                Type        Size    Used    Priority
/mnt/data_sda2/swapfile file        1048572 0       -2
              total        used        free      shared  buff/cache   available
Mem:         491320      375884       14432       11036      101004       87936
Swap:       1048572           0     1048572
```

### 2. 切回 `myshunt` 并观察内存峰值

```bash
ssh root@192.168.8.1 'uci set passwall.@global[0].node=myshunt && uci commit passwall && /etc/init.d/passwall restart'
```

这次没有触发 OOM-Killer，但有个很值得记下来的真实细节：**启动加载 `geosite.dat` + `geoip.dat` 时，`xray` 内存峰值冲到了 `225.7 MB RSS`，系统把约 `140 MB` 挤进了 Swap，启动过程花了约 1 分 46 秒**。等稳态后回落到：

```text
Name:   xray
State:  S (sleeping)
VmSize: 1557488 kB
VmRSS:   122476 kB
VmSwap:    3940 kB
              total        used        free      shared  buff/cache   available
Mem:         491320      386512       15604         560       89204       87848
Swap:       1048572      133376      915196
```

LuCI 界面上也可以看到 `代理节点` 已经切为 `Xray 分流：[分流总节点]`，并多出了 **分流规则** 标签页：

![外接 SSD 配置 1GB Swap 后，PassWall 分流总节点稳定运行](../assets/openwrt-passwall-gemini-myshunt.png)

### 3. 关闭 Shadowrocket 复测本机 Gemini App

先确认路由器连通（`ROUTER_G204=204 T=1.696705s`，出口为 `203.0.113.10` / US），再临时停掉本机 Shadowrocket：

- 本机 `curl -4 https://www.google.com/generate_204`：`MAC_V4_G204=204 T=1.765806s`
- 对本机安装的 Gemini App（Safari WebApp）发送 `cmd+r` 重载后读取页面状态，正常停留在 `Where should we start?`、`Chat`、`Turn on temporary chat`，不再出现地区不支持提示。

---

## 常见疑问（FAQ）

### 1. 为什么 IPv6 没有被 PassWall 接管？会不会有泄漏？

这次排查还顺带看到 `passwall.@global_forwarding[0].ipv6_tproxy='0'` 且 `dhcp.@dnsmasq[0].filter_aaaa='0'`，路由器 LAN 下发了公网 IPv6（`2409:8a55:...`），但 `ip6tables` 里 `PSW` 链直接 `RETURN`，`psw_gfw6` / `psw_black6` 没有任何规则引用（`References: 0`）。这次单节点切换后在 IPv4 下已经能稳定打开 Gemini；如果你之后再遇到偶尔被判定成国内 IP，可以进一步开启 PassWall 的 IPv6 透明代理（该固件内核已自带 `ip6table_mangle` 与 `nf_tproxy_ipv6`），或在 dnsmasq 中开启 `filter_aaaa='1'`。

### 2. 为什么配了 Swap 以后，切回 `myshunt` 启动还是那么慢？

因为加载 `geosite.dat` + `geoip.dat` 的瞬间峰值达到了 **225.7 MB RSS**，加上 `tailscaled`（约 88.7 MB），物理内存会被压到只剩约 20 MB 并触发换页，所以重启后要等约 1～2 分钟才能进入稳态（稳态后 `xray` 仅占 ~120 MB RSS，可用内存回到 ~86 MB）。如果追求极速重启和更低延迟，单节点直连（`25.5 MB RSS`、`0.94s`）依然更轻快；如果需要按类别分流到不同地区节点（AI / Crypto / YouTube 各走各的节点），加 Swap 后 `myshunt` 完全可用。

### 3. 为什么文章里没有把 PassWall 的完整节点 JSON 贴出来？

节点配置里的 `uuid` 和 `ws_path` 属于明文凭据，只要泄露别人就能直接白嫖你的节点，所以只保留节点名、域名和排查命令。

---

**一匹老码** · 本文由一匹老码与 Agent 协作完成：Agent 通过 SSH 排查了 GL-MT3000 上的 PassWall 配置、`ipset` 命中情况、`dmesg` OOM 日志和节点出口 IP，先用低内存直连节点跑通，再应要求在外接 SSD 上创建并持久化 1GB Swap、切回 `myshunt` 分流总节点，并在关闭本机 Shadowrocket 后完成了本机 Gemini App 与独立浏览器的端到端验证及真实截图遮罩。
