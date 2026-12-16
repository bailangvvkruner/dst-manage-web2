# docker-compose.yml 参考（32 位 Linux LuaJIT 分支）

本分支镜像基于 Debian 12（bookworm-slim），默认 `bin=132`（32 位 LuaJIT x86），内置 32 位安装包，数据目录统一为 `/app/data`。

> 模组隐藏铁律：服务器模组列表要“纯净无 mod”，但功能模组必须照常运行。只把 `modinfo.lua` 的 `client_only_mod` 改为 `true`、`server_only_mod` 改为 `false`、`server_filter_tags` 设为 `{}`；**禁止**从 `modoverrides.lua` 删除模组，且必须覆盖本地 `mods/`、各分片 `ugc_mods/` 与工坊缓存。面板会在每次启动世界前自动、幂等地重新应用（`internal/service/modhide`）。`all_clients_require_mod = true` 的模组不会被隐藏。启动后要用控制台 `KnownModIndex:GetServerModNames()` 验证为 0 个模组，同时日志仍有 `Loading mod:` 和 `current vm type: jit`。

```yaml
services:
  dst-admin-go:
    image: dst-admin-go:local-1.6.4-debian
    container_name: dst-admin-go
    init: true
    network_mode: host
    ulimits:
      stack: 67108864
      core: 0
    tmpfs:
      - /tmp:exec,mode:1777
    volumes:
      - /etc/localtime:/etc/localtime:ro
      - /data/dst/data:/app/data
      - /data/dst/steamcmd:/app/steamcmd
      - /data/dst/dst-dedicated-server:/app/dst-dedicated-server
      - /data/dst/mod:/app/mod
    restart: unless-stopped
```

- 数据卷：`/data/dst/data:/app/data` 必须挂载，包含 `dst_config`、存档 `DoNotStarveTogether/`、`backup/`、`mod/`、`password.txt`、数据库。
- `/app/dst-dedicated-server` 为游戏本体；`/app/steamcmd` 为 SteamCMD；`/app/mod` 对应 `mod_download_path`（配置里为 `/app/mod`）。
- 默认 HTTP 端口：8082；游戏 UDP 端口：10999（Master）、10998（Caves）、10888（Master 通信）。
- 首次登录默认账号 `admin / 123456`，请立即修改；确认 `/app/data/dst_config` 中 `bin=132`。
- 推荐设置 `init: true`、64MB 栈（递归 mod/世界生成需要）与 `/tmp` exec tmpfs；`core: 0` 避免生成大核心转储。
- DST 游戏更新后执行：

  ```bash
  docker exec dst-admin-go bash /app/install-luajit.sh --repair --hide --selftest --no-set-bin
  ```

- 启动世界前面板会自动隐藏模组；控制台验证：

  ```lua
  local t=KnownModIndex:GetServerModNames()
  local n=0
  for _ in pairs(t) do n=n+1 end
  print("MODTEST mods="..n.." list="..table.concat(t,","))
  ```
