# 常见问题 FAQ（32 位 Linux LuaJIT 分支）

## 铁律：模组隐藏（先看）

面板默认让服务器模组列表保持“纯净无 mod”，但服务器功能模组必须继续运行：

1. **隐藏 ≠ 卸载**：不要从 `modoverrides.lua` 删除模组，否则功能一起失效。
2. **只改 `modinfo.lua` 三个字段**：`client_only_mod = true`、`server_only_mod = false`、`server_filter_tags = {}`。
3. **只隐藏客户端不需要的模组**：`all_clients_require_mod = true` 的模组必须跳过（面板自动跳过）。
4. **覆盖所有副本**：本地 `mods/`、每个分片的 `ugc_mods/`、`mod_download_path` 下的工坊缓存。
5. **每次启动世界前重新应用**：Steam/面板更新会覆盖 `modinfo.lua`；新版面板在 `Start`/`StartAll` 前自动执行 `internal/service/modhide`，无需手动 `sed`。
6. **启动后双重验证**：
   - 控制台 `KnownModIndex:GetServerModNames()` 返回 0 个模组；
   - 日志仍有 `Loading mod: ...`，且模组功能函数/命令存在（例如 `type(gc_clean) == "function"`）。
7. **LuaJIT 更新后必须修复**：`docker exec dst-admin-go bash /app/install-luajit.sh --repair --hide --selftest --no-set-bin`。

## 为什么我无法安装环境？

- 32 位 Linux 注入要求宿主支持运行 32 位 ELF（`ld-linux.so.2`、32 位 glibc）。Debian 12 / Ubuntu 20.04 均可；确认容器内 `install-luajit.sh` 的 glibc 预检通过。
- 镜像已内置 `/app/packages/linux_x86_Mod.zip`，离线也能安装；若手动安装，确认下载的是 `linux_x86_Mod.zip`，不要用上游 64 位 `linux_Mod.zip`（需要 `GLIBC_2.38`/`GLIBCXX_3.4.32`，本环境无法加载）。
- 确认磁盘空间充足且容器以读写方式挂载游戏目录。

## 为什么我开服后找不到服务器？

- UDP 端口：Master `10999`、Caves `10998`、Master 通信 `10888` 需要放行；`network_mode: host` 时直接使用宿主端口。
- 面板“在线查服”若显示离线，先确认世界日志出现 `Online Server Started on port: 10999` / `10998`。
- 确认客户端版本、模组与服务器一致；集群 token 有效。

## 为什么开服后会有两个同名的房间？

通常是重复启动或旧进程未退出：在面板停止所有世界后确认没有残留 DST 进程（`screen -ls`、`ps`），再启动一次。切换多世界/端口配置后更要注意旧实例。

## 我可以自己上传存档吗？

可以。停止世界并备份后，把存档放入 `/app/data/DoNotStarveTogether/<cluster>/`，通过面板的存档管理/世界配置确认集群名、分片名与 `cluster.ini`/`server.ini` 一致后再启动。上传前不要覆盖正在运行的世界。

## 为什么启动房间后，有些模组没有装上？

- 确认模组在面板已启用并保留在 `modoverrides.lua` 中；取消启用或删除条目不会加载该模组。
- 查看日志：`Loading mod: workshop-...` 表示服务端已加载；`KnownModIndex:GetServerModNames()` 为空是自动隐藏的结果，不代表模组没装。
- 客户端必需模组（`all_clients_require_mod = true`）不会被隐藏，客户端也必须安装。
- 下载失败时检查 `/app/mod` 挂载与网络；必要时用 SteamCMD 更新/重新下载工坊内容。

## 为什么我无法连接到面板？

- 默认端口 TCP 8082；检查容器是否运行（`docker compose ps`）、端口是否被占用、防火墙是否放行。
- 查看容器日志 `docker logs dst-admin-go`；确认挂载了 `/app/data`（旧版为 `/app/dst_config`）且 `password.txt` 存在。
- 忘记密码时停止容器，备份后修改 `/data/dst/data/password.txt` 再启动。

## 怎么获取游戏 token？

在 Klei 账号页面生成 DST 专用服务器 token，写入 `/app/data/DoNotStarveTogether/<cluster>/cluster_token.txt`（或通过面板配置）。多台机器串联时所有世界 token 必须一致，不要把 token 提交到公开仓库。

## 房间启动失败

- 查看世界日志 `/app/data/DoNotStarveTogether/<cluster>/<shard>/server_log.txt` 与启动日志 `/app/dst-dedicated-server/data/unsafedata/ds_luajit_boot.log`。
- 检查 `bin` 是否为 `132`，以及日志是否显示 `Mode: 32-bit`、`x32`、`[luajit] current vm type: jit`。
- 如果报 `GLIBCXX_... not found` 或启动器指向错误路径，执行 `install-luajit.sh --repair --hide --selftest --no-set-bin`。
- 如果日志显示 `current vm type: interpreter` 或模组加载异常，检查 `Mod/signatures_server.json` 是否匹配当前 DST build `765779`；游戏更新后需重新生成 `linux-x86` 特征码。
- 内存不足时确认宿主机可用内存/swap；每个 32 位进程虚拟地址空间上限约 4 GiB。

## 房间显示当前模组版本过低

清理并更新模组：停止世界 → 在面板更新/重新下载该模组 → 确认 `/app/mod` 与 `ugc_mods/` 内版本一致。更新后重启世界，面板会自动重新隐藏模组；不要在更新过程中手动改 `modoverrides.lua` 删除条目。

## 活动模式开档（熔炉 / 暴食 / 海钓 / 杂草战争等）

在房间设置中选择对应世界生成预设/模板或按活动要求填写 `worldgenoverride.lua`，保存后新建世界。服务器功能模组同样遵守模组隐藏铁律：保留 `modoverrides.lua` 条目、由面板自动隐藏，启动后确认日志 `Loading mod:` 与控制台 `KnownModIndex:GetServerModNames()` 为空。具体预设参数以当前版本游戏与模组说明为准，修改前备份存档。
