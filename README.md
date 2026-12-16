# dst-manage-web2

`dst-admin-go` 的 Web 前端（React + Vite + Ant Design）。本仓库是 [carrot-hu23/dst-manage-web2](https://github.com/carrot-hu23/dst-manage-web2) 的配套分支，适配 **32 位 Linux LuaJIT 面板**。

## 功能重点

- **模组配置同步全部世界**：模组页右上角世界选择器新增 **全部世界（同步修改）**。选中后：
  - 绿色按钮变为“保存到 全部世界（同步修改）”，保存会写入所有世界；
  - 开关、配置选项、删除都会同步到 Master/Caves 等所有世界；
  - 选择单个世界时只修改当前世界，互不影响。
- **32 位 LuaJIT（`bin=132`）设置**：系统设置页支持选择 `bin=132`（LuaJIT x86）与 `bin=100`（LuaJIT x64），展示 LuaJIT 安装状态/架构/运行时，并可一键安装、修复和自检。
- **模组隐藏三模式**：模组页右上角新增「模组隐藏」分段选择，支持 **隐藏**（强制隐藏全部模组，包括 `all_clients_require_mod=true`，慎用）、**不隐藏**（恢复模组可见字段，让模组正常显示在服务器列表）、**自动检测**（默认/推荐，只隐藏客户端不需要的模组）；对应后端 `dst_config` 的 `hide_mods`（`hide/off/auto`），切换后立即生效，保存模组配置/启动世界/更新模组时也会按当前模式执行（详见后端 `dst-admin-go` 仓库的 `docs/mod-hiding.md`）。
- **其它**：`bin` 模式显示（32/64/box86/box64/LuaJIT x86/LuaJIT x64/性能补丁）、容器模式锁定固定路径设置。

> 模组隐藏铁律由后端自动执行，前端不需要手动改 `modinfo.lua`。不要在模组页取消启用或删除 `modoverrides.lua` 条目来“隐藏”模组，否则功能会失效。

## 开发

```bash
npm ci
npm run dev
```

开发时默认通过 Vite 代理访问后端 `http://127.0.0.1:8082`（可在 Vite 配置/环境变量中调整）。

## 构建

```bash
npm run build
```

产物输出到 `dist/`，由 `dst-admin-go` 后端静态托管（`/app/dist`）或由 GitHub Actions 在构建后端镜像时自动拉取本仓库构建。

## 发布

- 后端仓库：https://github.com/bailangvvkruner/dst-admin-go
- 本仓库：https://github.com/bailangvvkruner/dst-manage-web2
- LuaJIT 注入仓库：https://github.com/bailangvvkruner/DontStarveLuaJIT2

后端 `.github/workflows/release.yml` 默认 `FRONTEND_REPO=<owner>/dst-manage-web2`、`FRONTEND_REF=main`，推送 tag 或手动触发时会拉取本仓库 `main` 分支并执行 `npm ci && npm run build`。
