# 饥荒服务器多台机器串联教程

当单台机器性能不足以承载多个世界时，可以把世界分摊到多台服务器：主世界放在公网服务器，从世界可以放在内网/本地机器。

> 模组隐藏铁律：多台机器上的每个世界都必须执行同一套隐藏规则。只改 `modinfo.lua` 的 `client_only_mod = true`、`server_only_mod = false`、`server_filter_tags = {}`，**不要**从 `modoverrides.lua` 删除模组；必须覆盖每台机器的本地 `mods/`、各分片 `ugc_mods/` 与工坊缓存。新版面板在每次启动世界前自动应用（`internal/service/modhide`），`all_clients_require_mod = true` 的模组会跳过。启动后每个分片控制台 `KnownModIndex:GetServerModNames()` 都应为空，同时日志仍有 `Loading mod:`；32 位 LuaJIT 分片还要确认 `[luajit] current vm type: jit`。

主世界通信端口 **master_port** 需要开放 UDP；所有世界的 cluster token 必须一致。

## 示例拓扑

| 服务器 | IP | 身份 | 公网 IP |
| --- | --- | --- | --- |
| 主世界 | 139.159.184.218（示例） | 主世界（地面） | 需要 |
| 从世界1 | 192.168.9.203（示例） | 从世界（洞穴） | 不需要 |

![Untitled](misc/images/DontStarveServerMultipleMachinesSeriesTutorial/Untitled.png)

超过两层时需启用《多层选择器》模组；所有世界 `cluster_token.txt` 内容保持一致，且启动时所有机器上的游戏版本、模组列表尽量一致。

## 主世界配置

在云服务器面板打开房间设置 → `全部` → 多世界/网络设置：

- 绑定 IP：`0.0.0.0`
- 主世界 IP：主服务器公网 IP（示例 `139.159.184.218`）
- 主世界通信端口 `master_port` 放行 UDP
- 如有通信密码，所有世界保持一致

![Untitled](misc/images/DontStarveServerMultipleMachinesSeriesTutorial/Untitled%201.png)

## 从世界配置

在本地/内网面板同样只修改绑定 IP 与主世界 IP：

- 绑定 IP：`127.0.0.1`
- 主世界 IP：主服务器公网 IP（示例 `139.159.184.218`）
- 通信密码（如有）与主世界一致

![Untitled](misc/images/DontStarveServerMultipleMachinesSeriesTutorial/Untitled%202.png)

每台机器都按需设置自己的 `bin`（32 位 LuaJIT 为 `bin=132`）并确认游戏本体已安装 LuaJIT 注入；启动前面板会自动隐藏模组。游戏更新后每台机器都要恢复 LuaJIT 启动器。

## 启动顺序

依次启动 **主世界 → 从世界1 → …**。

主世界日志示例：

```text
Validating portal[10] <-> <nil>[10] (inactive)
Server registered via geo DNS in ap-southeast-1
Sim paused
```

从世界日志出现以下内容表示连接成功：

```text
[Shard] secondary shard LUA is now ready!
Sim paused
```

![Untitled](misc/images/DontStarveServerMultipleMachinesSeriesTutorial/Untitled%203.png)

然后用在线查服确认所有世界已连接。

## 注意项（含铁律）

1. 所有世界的模组尽量保持一致（任务模组、五格等），尤其是跨世界传送/物品相关模组；不一致可能丢物品或报错。
2. 所有世界 `cluster_token.txt` 必须相同；启动前确认每台机器模组已按铁律自动隐藏且功能仍加载。
3. 游戏本体更新时所有机器都要更新；更新后每台机器重新执行 `install-luajit.sh --repair --hide --selftest --no-set-bin` 或 `Mod/install_linux.sh`。
4. 增减模组需要所有世界统一修改并重启；不要通过删除 `modoverrides.lua` 条目来“隐藏”。
5. 从世界不能开天体、不能换人。
6. 每个分片启动后验证 `KnownModIndex:GetServerModNames()` 为空、日志仍有 `Loading mod:`，32 位分片日志有 `current vm type: jit`。

## 参考

- https://atjiu.github.io/dstmod-tutorial/#/multi_dedicated_server
