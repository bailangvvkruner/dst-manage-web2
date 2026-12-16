# 面板开多层世界教程

开启多层世界（Master + 多个 Caves/从世界）在面板里只需要添加世界、配置多层选择器并启动所有世界。本分支的 32 位 Linux LuaJIT 镜像默认 `bin=132`，全流程同样适用。

> 模组隐藏铁律：启动世界前面板会自动为客户端不需要的模组应用 `client_only_mod = true`、`server_only_mod = false`、`server_filter_tags = {}`，并覆盖本地 `mods/`、所有分片 `ugc_mods/` 与工坊缓存。**不要**为了“隐藏”删除 `modoverrides.lua` 中的模组；`all_clients_require_mod = true` 的模组不会被隐藏。启动后控制台 `KnownModIndex:GetServerModNames()` 必须为空，同时日志仍有 `Loading mod:`。详见后端仓库 `docs/mod-hiding.md`。

**下面以“一个森林 + 两个洞穴”共三层世界为例。**

## 1. 添加世界

在房间设置 → 多世界设置里添加两个世界。面板默认已经按顺序配置好端口、世界 ID 和世界名，一般无需改动；确认每个世界没有端口冲突即可。

![Untitled](misc/images/DontStarveMultiWorldTotorial/Untitled.png)

添加完成后的界面：

![Untitled](misc/images/DontStarveMultiWorldTotorial/Untitled%201.png)

## 2. 配置多层选择器

打开多层选择器配置，按界面填写世界 id、分类、分流等信息后保存，面板会添加/启用多层世界选择模组。模组配置同样支持右上角世界选择器切换「全部世界（同步修改）」，保存会同步到所有世界。

![Untitled](misc/images/DontStarveMultiWorldTotorial/Untitled%202.png)

## 3. 启动所有世界

点击“启动全部世界”。日志中应出现多层选择器模组加载：

```text
Mod: workshop-1754389029 (多层世界选择器)	Loading modmain.lua
```

以及分片连接成功：

```text
[Shard] Secondary shard 洞穴2(3) connected: [LAN] 127.0.0.1
[Shard] Secondary 洞穴2(3) ready!
World 3 is now connected
[SyncWorldSettings] Resyncing master world option ... to secondary shards.
```

同时确认 32 位 LuaJIT 仍生效：

```text
Mode: 32-bit
AppVersion::GetArchitecture() x32
[luajit] current vm type: jit target vm type: jit
```

![Untitled](misc/images/DontStarveMultiWorldTotorial/Untitled%203.png)

## 4. 在线查服验证世界层数

打开查服页面，查看房间层数/世界列表是否与配置一致（示例为 2 个从世界 + 1 个主世界，共 3 层）。

![Untitled](misc/images/DontStarveMultiWorldTotorial/Untitled%204.png)

## 5. 验证模组隐藏（铁律）

向每个分片的 screen 控制台发送：

```lua
local t=KnownModIndex:GetServerModNames()
local n=0
for _ in pairs(t) do n=n+1 end
print("MODTEST mods="..n.." list="..table.concat(t,","))
```

预期所有分片都输出 `MODTEST mods=0 list=`，同时日志中仍能看到所需模组 `Loading mod:` 和 `[luajit] current vm type: jit`。
