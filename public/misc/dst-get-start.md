# 部署教程（32 位 Linux LuaJIT 面板）

## 铁律（先记住）

- **隐藏模组 ≠ 卸载模组**：只改 `modinfo.lua` 的 `client_only_mod = true`、`server_only_mod = false`、`server_filter_tags = {}`，**不要**从 `modoverrides.lua` 删除模组。
- 只隐藏客户端不需要下载的模组；`all_clients_require_mod = true` 的模组必须跳过。
- 隐藏必须覆盖所有副本（本地 `mods/`、每个分片 `ugc_mods/`、工坊缓存），并且**每次启动世界前重新应用**。新版面板已自动运行 `internal/service/modhide`，无需手动 sed。
- 启动后必须验证：两个分片控制台 `KnownModIndex:GetServerModNames()` 返回空，同时日志仍有 `Loading mod:` 和 `[luajit] current vm type: jit`。
- DST 更新/重装后必须恢复 LuaJIT 启动器：`docker exec dst-admin-go bash /app/install-luajit.sh --repair --hide --selftest --no-set-bin`。

## Linux 部署（推荐，32 位 LuaJIT x86）

1. 准备宿主目录（以 OpenWrt / 自定义目录为例）：

   ```bash
   mkdir -p /data/dst/{data,steamcmd,dst-dedicated-server,mod}
   ```

2. 编写 `docker-compose.yml`，见 [Docker-compose.md](Docker-compose.md)；镜像默认 `bin=132`（32 位 LuaJIT x86）。
3. 启动：

   ```bash
   docker compose up -d
   ```

4. 访问 `http://<host>:8082`，初始账号 `admin / 123456`，登录后立即修改密码。
5. 在系统设置确认启动模式为 `132`（LuaJIT x86）；若使用旧镜像或手动部署，可执行：

   ```bash
   docker exec dst-admin-go bash /app/install-luajit.sh --arch 32 --hide --selftest --no-set-bin
   ```

6. 在面板创建/导入世界，启用所需服务器功能模组（保留 `modoverrides.lua` 条目），启动所有世界。
7. 查看日志确认 `Mode: 32-bit`、`AppVersion::GetArchitecture() x32`、`[luajit] current vm type: jit`；控制台确认 `KnownModIndex:GetServerModNames()` 为空。

Linux 游戏本体更新后：停止所有世界 → 面板更新游戏 → 执行 `install-luajit.sh --repair --hide --selftest --no-set-bin` → 再启动世界（启动前自动隐藏模组）。

## Windows 部署教程

Windows 部署视频：

<iframe src="//player.bilibili.com/player.html?isOutside=true&aid=115444711163259&bvid=BV1Jas2z5Ezs&cid=33433978928&p=1&autoplay=0" scrolling="no" border="0" frameborder="0" framespacing="0" allowfullscreen="true">
</iframe>

32 位 LuaJIT 注入仅支持 Linux 专用服务器，Windows 请使用官方服务器模式。

## MacOS/arm64 部署教程

参考文档：https://hub.docker.com/repository/docker/hujinbo23/dst-admin-go-arm64/general

## FAQ

### 模组失效问题

- 先确认没有从 `modoverrides.lua` 删除模组；隐藏只需要改 `modinfo.lua`。
- 重启世界，查看面板日志是否有 `已自动隐藏模组:` 或 `启动前自动隐藏模组完成:`。
- 如果 `all_clients_require_mod = true`，该模组不会被隐藏，也不会因此失效。
- LuaJIT 模组失效时检查日志 `ds_luajit_boot.log` 是否有 `load: OK`，并重新执行 `install-luajit.sh --repair --hide --selftest --no-set-bin`。

### 游戏更新失败

- 确认容器与宿主的 SteamCMD 目录权限/磁盘空间正常。
- 更新前停止所有世界。
- 若更新卡在旧状态，先备份存档，再通过面板重新安装/更新游戏本体；更新完成后必须恢复 LuaJIT 启动器。
